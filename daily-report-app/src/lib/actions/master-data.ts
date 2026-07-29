"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getSessionContext, writeAuditLog } from "@/lib/auth";
import { nameOptionMutationSchema, OPTION_KIND_LABELS, type OptionKind } from "@/lib/validations/master-data";
import { errorState, successState, type ActionState } from "@/lib/actions/types";
import type { NameOption } from "@/types/database";

const TABLES: Record<OptionKind, string> = {
  contact: "contact_name_options",
  project: "project_name_options",
};

export type CreateOptionResult = ActionState & { option?: { id: string; name: string } };

/** 氏名候補 / 案件名候補を新規追加する */
export async function createNameOptionAction(input: unknown): Promise<CreateOptionResult> {
  const context = await getSessionContext();
  if (!context || !context.profile.is_active) {
    return errorState("セッションの有効期限が切れました。再度ログインしてください。");
  }

  const parsed = nameOptionMutationSchema.safeParse(input);
  if (!parsed.success) {
    return errorState(parsed.error.issues[0]?.message ?? "入力内容をご確認ください");
  }
  const { kind, name } = parsed.data;
  const table = TABLES[kind];
  const supabase = await createClient();

  // 同一担当者内での重複を防ぐ（DB 側にもユニーク制約あり）
  const { data: duplicate } = await supabase
    .from(table)
    .select("id,name,is_active")
    .eq("user_id", context.userId)
    .ilike("name", name)
    .maybeSingle<Pick<NameOption, "id" | "name" | "is_active">>();

  if (duplicate) {
    if (!duplicate.is_active) {
      return errorState(
        `同じ${OPTION_KIND_LABELS[kind]}が利用停止中で登録されています。プルダウン管理から再有効化してください。`,
      );
    }
    return errorState(`同じ${OPTION_KIND_LABELS[kind]}がすでに登録されています。`);
  }

  const { data: last } = await supabase
    .from(table)
    .select("sort_order")
    .eq("user_id", context.userId)
    .order("sort_order", { ascending: false })
    .limit(1)
    .maybeSingle<{ sort_order: number }>();

  const { data, error } = await supabase
    .from(table)
    .insert({ user_id: context.userId, name, sort_order: (last?.sort_order ?? 0) + 1 })
    .select("id,name")
    .single<{ id: string; name: string }>();

  if (error || !data) {
    return errorState(`${OPTION_KIND_LABELS[kind]}候補を追加できませんでした。`);
  }

  await writeAuditLog({
    action: "option_create",
    targetType: table,
    targetId: data.id,
    metadata: { name: data.name },
  });

  revalidatePath("/master-data");
  revalidatePath("/activities/new");
  return { ...successState(`${OPTION_KIND_LABELS[kind]}候補を追加しました`), option: data };
}

/** 候補の名称を変更する */
export async function renameNameOptionAction(input: unknown): Promise<ActionState> {
  const context = await getSessionContext();
  if (!context || !context.profile.is_active) {
    return errorState("セッションの有効期限が切れました。再度ログインしてください。");
  }

  const parsed = nameOptionMutationSchema.safeParse(input);
  const optionId = (input as { id?: unknown })?.id;
  if (!parsed.success || typeof optionId !== "string") {
    return errorState(parsed.success ? "対象が見つかりません。" : parsed.error.issues[0]!.message);
  }

  const { kind, name } = parsed.data;
  const table = TABLES[kind];
  const supabase = await createClient();

  const { data: duplicate } = await supabase
    .from(table)
    .select("id")
    .eq("user_id", context.userId)
    .ilike("name", name)
    .neq("id", optionId)
    .maybeSingle<{ id: string }>();

  if (duplicate) return errorState(`同じ${OPTION_KIND_LABELS[kind]}がすでに登録されています。`);

  // user_id 条件を付けることで、他人の候補は更新できない（RLS と二重で防御）
  const { error } = await supabase
    .from(table)
    .update({ name })
    .eq("id", optionId)
    .eq("user_id", context.userId);

  if (error) return errorState("名称を変更できませんでした。");

  await writeAuditLog({
    action: "option_update",
    targetType: table,
    targetId: optionId,
    metadata: { name },
  });
  revalidatePath("/master-data");
  return successState("名称を変更しました");
}

/** 候補の利用停止 / 再有効化 */
export async function toggleNameOptionAction(input: {
  kind: OptionKind;
  id: string;
  isActive: boolean;
}): Promise<ActionState> {
  const context = await getSessionContext();
  if (!context || !context.profile.is_active) {
    return errorState("セッションの有効期限が切れました。再度ログインしてください。");
  }
  const table = TABLES[input.kind];
  if (!table || typeof input.id !== "string") return errorState("対象が見つかりません。");

  const supabase = await createClient();
  const { error } = await supabase
    .from(table)
    .update({ is_active: Boolean(input.isActive) })
    .eq("id", input.id)
    .eq("user_id", context.userId);

  if (error) return errorState("状態を変更できませんでした。");

  await writeAuditLog({
    action: "option_update",
    targetType: table,
    targetId: input.id,
    metadata: { is_active: input.isActive },
  });
  revalidatePath("/master-data");
  return successState(input.isActive ? "候補を再有効化しました" : "候補を利用停止しました");
}

/** 候補の並び替え（上下の入れ替え） */
export async function moveNameOptionAction(input: {
  kind: OptionKind;
  id: string;
  direction: "up" | "down";
}): Promise<ActionState> {
  const context = await getSessionContext();
  if (!context || !context.profile.is_active) {
    return errorState("セッションの有効期限が切れました。再度ログインしてください。");
  }
  const table = TABLES[input.kind];
  if (!table || typeof input.id !== "string") return errorState("対象が見つかりません。");

  const supabase = await createClient();
  const { data: rows } = await supabase
    .from(table)
    .select("id,sort_order")
    .eq("user_id", context.userId)
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: true });

  if (!rows) return errorState("並び替えできませんでした。");

  const index = rows.findIndex((row) => row.id === input.id);
  const targetIndex = input.direction === "up" ? index - 1 : index + 1;
  if (index < 0 || targetIndex < 0 || targetIndex >= rows.length) {
    return successState("並び順は変更されませんでした");
  }

  const current = rows[index];
  const target = rows[targetIndex];

  // 連番を振り直してから入れ替える（sort_order の重複対策）
  const updates = rows.map((row, position) => ({
    id: row.id,
    sort_order:
      row.id === current.id ? targetIndex + 1 : row.id === target.id ? index + 1 : position + 1,
  }));

  for (const update of updates) {
    await supabase
      .from(table)
      .update({ sort_order: update.sort_order })
      .eq("id", update.id)
      .eq("user_id", context.userId);
  }

  await writeAuditLog({ action: "option_reorder", targetType: table, targetId: input.id });
  revalidatePath("/master-data");
  return successState("並び順を変更しました");
}
