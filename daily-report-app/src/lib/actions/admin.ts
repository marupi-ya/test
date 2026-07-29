"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getSessionContext, writeAuditLog } from "@/lib/auth";
import { getAppUrl } from "@/lib/env";
import {
  appSettingsSchema,
  createUserSchema,
  toggleUserActiveSchema,
  updateUserSchema,
} from "@/lib/validations/admin";
import { errorState, successState, toFieldErrors, type ActionState } from "@/lib/actions/types";
import { SETTING_KEYS } from "@/lib/constants";

/** 管理者かどうかをサーバー側で検証する */
async function assertAdmin() {
  const context = await getSessionContext();
  if (!context || !context.profile.is_active || context.profile.role !== "admin") {
    return null;
  }
  return context;
}

/** 担当者アカウントの新規作成（初期パスワード設定 or 招待メール） */
export async function createUserAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const context = await assertAdmin();
  if (!context) return errorState("この操作を行う権限がありません。");

  const parsed = createUserSchema.safeParse({
    displayName: String(formData.get("displayName") ?? ""),
    email: String(formData.get("email") ?? ""),
    method: String(formData.get("method") ?? "password"),
    password: String(formData.get("password") ?? ""),
    role: String(formData.get("role") ?? "user"),
  });
  if (!parsed.success) {
    return errorState("入力内容をご確認ください", toFieldErrors(parsed.error.issues));
  }
  const input = parsed.data;

  let admin;
  try {
    admin = createAdminClient();
  } catch {
    return errorState(
      "サーバーの設定が不足しているため、アカウントを作成できません（SUPABASE_SERVICE_ROLE_KEY 未設定）。",
    );
  }

  const email = input.email.trim().toLowerCase();

  const created =
    input.method === "invite"
      ? await admin.auth.admin.inviteUserByEmail(email, {
          data: { display_name: input.displayName },
          redirectTo: `${getAppUrl()}/auth/callback?next=/reset-password`,
        })
      : await admin.auth.admin.createUser({
          email,
          password: input.password ?? "",
          email_confirm: true,
          user_metadata: { display_name: input.displayName },
        });

  if (created.error || !created.data.user) {
    const message = created.error?.message ?? "";
    if (/already|registered|exists/i.test(message)) {
      return errorState("このメールアドレスはすでに登録されています。", {
        email: "このメールアドレスはすでに登録されています",
      });
    }
    return errorState("担当者アカウントを作成できませんでした。");
  }

  // プロフィールはトリガーで作成される。表示名と権限をここで確定させる。
  const { error: profileError } = await admin
    .from("profiles")
    .update({ display_name: input.displayName, role: input.role, is_active: true })
    .eq("id", created.data.user.id);

  if (profileError) {
    return errorState("アカウントは作成されましたが、担当者情報の登録に失敗しました。");
  }

  await writeAuditLog({
    action: "user_create",
    targetType: "profile",
    targetId: created.data.user.id,
    metadata: { email, role: input.role, method: input.method },
  });

  revalidatePath("/admin/users");
  return successState(
    input.method === "invite"
      ? "招待メールを送信しました"
      : "担当者アカウントを作成しました",
  );
}

/** 担当者情報の編集（氏名・権限） */
export async function updateUserAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const context = await assertAdmin();
  if (!context) return errorState("この操作を行う権限がありません。");

  const parsed = updateUserSchema.safeParse({
    userId: String(formData.get("userId") ?? ""),
    displayName: String(formData.get("displayName") ?? ""),
    role: String(formData.get("role") ?? "user"),
  });
  if (!parsed.success) {
    return errorState("入力内容をご確認ください", toFieldErrors(parsed.error.issues));
  }

  // 自分自身の権限を誤って引き下げないようにする
  if (parsed.data.userId === context.userId && parsed.data.role !== "admin") {
    return errorState("自分自身の管理者権限は変更できません。");
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("profiles")
    .update({ display_name: parsed.data.displayName, role: parsed.data.role })
    .eq("id", parsed.data.userId);

  if (error) return errorState("担当者情報を更新できませんでした。");

  await writeAuditLog({
    action: "user_update",
    targetType: "profile",
    targetId: parsed.data.userId,
    metadata: { role: parsed.data.role },
  });
  revalidatePath("/admin/users");
  return successState("担当者情報を更新しました");
}

/** アカウントの利用停止 / 再有効化 */
export async function toggleUserActiveAction(input: {
  userId: string;
  isActive: boolean;
}): Promise<ActionState> {
  const context = await assertAdmin();
  if (!context) return errorState("この操作を行う権限がありません。");

  const parsed = toggleUserActiveSchema.safeParse(input);
  if (!parsed.success) return errorState("対象が見つかりません。");

  // 管理者自身のアカウントを誤って利用停止できないようにする
  if (parsed.data.userId === context.userId) {
    return errorState("自分自身のアカウントは利用停止できません。");
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("profiles")
    .update({ is_active: parsed.data.isActive })
    .eq("id", parsed.data.userId);

  if (error) return errorState("利用状態を変更できませんでした。");

  await writeAuditLog({
    action: parsed.data.isActive ? "user_activate" : "user_deactivate",
    targetType: "profile",
    targetId: parsed.data.userId,
  });
  revalidatePath("/admin/users");
  return successState(
    parsed.data.isActive ? "アカウントを再有効化しました" : "アカウントを利用停止しました",
  );
}

/** システム設定の更新 */
export async function updateAppSettingsAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const context = await assertAdmin();
  if (!context) return errorState("この操作を行う権限がありません。");

  const parsed = appSettingsSchema.safeParse({
    adminCanEditRecords: formData.get("adminCanEditRecords") === "on",
    trashRetentionDays: Number(formData.get("trashRetentionDays") ?? 30),
  });
  if (!parsed.success) {
    return errorState("入力内容をご確認ください", toFieldErrors(parsed.error.issues));
  }

  const supabase = await createClient();
  const now = new Date().toISOString();
  const { error } = await supabase.from("app_settings").upsert(
    [
      {
        key: SETTING_KEYS.adminCanEditRecords,
        value: parsed.data.adminCanEditRecords,
        updated_at: now,
        updated_by: context.userId,
      },
      {
        key: SETTING_KEYS.trashRetentionDays,
        value: parsed.data.trashRetentionDays,
        updated_at: now,
        updated_by: context.userId,
      },
    ],
    { onConflict: "key" },
  );

  if (error) return errorState("システム設定を更新できませんでした。");

  await writeAuditLog({
    action: "settings_update",
    targetType: "app_settings",
    metadata: { ...parsed.data },
  });
  revalidatePath("/admin/settings");
  return successState("システム設定を更新しました");
}
