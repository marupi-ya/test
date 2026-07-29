"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getSessionContext, writeAuditLog } from "@/lib/auth";
import { activityPayloadSchema, type ActivityPayload } from "@/lib/validations/activity";
import { errorState, successState, toFieldErrors, type ActionState } from "@/lib/actions/types";
import { SETTING_KEYS } from "@/lib/constants";

export type SaveActivityResult = ActionState & { id?: string };

function toRow(payload: ActivityPayload, userId: string) {
  return {
    user_id: userId,
    contact_name_id: payload.contactNameId,
    project_name_id: payload.projectNameId,
    last_contact: payload.lastContact,
    next_action: payload.nextAction,
    next_action_due_date: payload.nextActionDueDate,
    expected_order_date: payload.expectedOrderDate,
    expected_order_date_precision: payload.expectedOrderDatePrecision,
    status: payload.status,
    memo: payload.memo,
    is_draft: payload.isDraft,
  };
}

/** 管理者が他人の記録を編集できる設定かどうか */
async function adminCanEditRecords(): Promise<boolean> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("app_settings")
    .select("value")
    .eq("key", SETTING_KEYS.adminCanEditRecords)
    .maybeSingle<{ value: unknown }>();
  return data?.value === true;
}

/** 活動記録の新規登録・更新（下書き保存を含む） */
export async function saveActivityAction(input: unknown): Promise<SaveActivityResult> {
  const context = await getSessionContext();
  if (!context || !context.profile.is_active) {
    return errorState("セッションの有効期限が切れました。再度ログインしてください。");
  }

  const shape = activityPayloadSchema.safeParse(
    typeof input === "object" && input !== null ? { ...(input as Record<string, unknown>), id: undefined } : {},
  );
  if (!shape.success) {
    return errorState("入力内容をご確認ください", toFieldErrors(shape.error.issues));
  }
  const payload = shape.data;
  const recordId =
    typeof input === "object" && input !== null && typeof (input as { id?: unknown }).id === "string"
      ? String((input as { id: string }).id)
      : undefined;

  // 正式登録時の必須チェック（DB の CHECK 制約と同じ条件をサーバー側でも検証）
  if (!payload.isDraft) {
    const fieldErrors: Record<string, string> = {};
    if (!payload.contactNameId) fieldErrors.contactNameId = "氏名を選択してください";
    if (!payload.projectNameId) fieldErrors.projectNameId = "案件名を選択してください";
    if (!payload.lastContact.trim()) fieldErrors.lastContact = "最終コンタクトを入力してください";
    if (Object.keys(fieldErrors).length > 0) {
      return errorState("入力内容をご確認ください", fieldErrors);
    }
  }

  const supabase = await createClient();

  if (recordId) {
    // 既存レコードの所有者を確認する（URL 直接指定による他人のデータ更新を防ぐ）
    const { data: existing } = await supabase
      .from("activity_records")
      .select("id,user_id,is_deleted")
      .eq("id", recordId)
      .maybeSingle<{ id: string; user_id: string; is_deleted: boolean }>();

    if (!existing || existing.is_deleted) {
      return errorState("対象の活動記録が見つかりません。");
    }

    const isOwner = existing.user_id === context.userId;
    const canEditAsAdmin = context.profile.role === "admin" && (await adminCanEditRecords());
    if (!isOwner && !canEditAsAdmin) {
      return errorState("この活動記録を編集する権限がありません。");
    }

    const { error } = await supabase
      .from("activity_records")
      .update(toRow(payload, existing.user_id))
      .eq("id", recordId);

    if (error) {
      return errorState("活動記録を更新できませんでした。入力内容をご確認ください。");
    }

    await writeAuditLog({
      action: "activity_update",
      targetType: "activity_record",
      targetId: recordId,
      metadata: { is_draft: payload.isDraft },
    });

    revalidatePath("/activities");
    revalidatePath(`/activities/${recordId}`);
    revalidatePath("/dashboard");
    return { ...successState(payload.isDraft ? "下書きを保存しました" : "活動記録を更新しました"), id: recordId };
  }

  const { data, error } = await supabase
    .from("activity_records")
    .insert(toRow(payload, context.userId))
    .select("id")
    .single<{ id: string }>();

  if (error || !data) {
    return errorState("活動記録を登録できませんでした。入力内容をご確認ください。");
  }

  await writeAuditLog({
    action: "activity_create",
    targetType: "activity_record",
    targetId: data.id,
    metadata: { is_draft: payload.isDraft },
  });

  revalidatePath("/activities");
  revalidatePath("/dashboard");
  return { ...successState(payload.isDraft ? "下書きを保存しました" : "活動記録を登録しました"), id: data.id };
}

/** 論理削除（管理者が一定期間復元できる） */
export async function deleteActivityAction(recordId: string): Promise<ActionState> {
  const context = await getSessionContext();
  if (!context || !context.profile.is_active) {
    return errorState("セッションの有効期限が切れました。再度ログインしてください。");
  }
  if (typeof recordId !== "string" || recordId.length === 0) {
    return errorState("対象の活動記録が見つかりません。");
  }

  const supabase = await createClient();
  const { data: existing } = await supabase
    .from("activity_records")
    .select("id,user_id")
    .eq("id", recordId)
    .maybeSingle<{ id: string; user_id: string }>();

  if (!existing) return errorState("対象の活動記録が見つかりません。");

  const isOwner = existing.user_id === context.userId;
  const canEditAsAdmin = context.profile.role === "admin" && (await adminCanEditRecords());
  if (!isOwner && !canEditAsAdmin) {
    return errorState("この活動記録を削除する権限がありません。");
  }

  const { error } = await supabase
    .from("activity_records")
    .update({ is_deleted: true, deleted_at: new Date().toISOString() })
    .eq("id", recordId);

  if (error) return errorState("活動記録を削除できませんでした。");

  await writeAuditLog({
    action: "activity_delete",
    targetType: "activity_record",
    targetId: recordId,
  });

  revalidatePath("/activities");
  revalidatePath("/dashboard");
  return successState("活動記録を削除しました");
}

/** 削除済みの活動記録を復元する（管理者のみ） */
export async function restoreActivityAction(recordId: string): Promise<ActionState> {
  const context = await getSessionContext();
  if (!context || context.profile.role !== "admin" || !context.profile.is_active) {
    return errorState("この操作を行う権限がありません。");
  }
  if (!(await adminCanEditRecords())) {
    return errorState("管理者による編集は現在許可されていません。システム設定をご確認ください。");
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("activity_records")
    .update({ is_deleted: false, deleted_at: null })
    .eq("id", recordId);

  if (error) return errorState("活動記録を復元できませんでした。");

  await writeAuditLog({
    action: "activity_restore",
    targetType: "activity_record",
    targetId: recordId,
  });
  revalidatePath("/admin/activities");
  return successState("活動記録を復元しました");
}
