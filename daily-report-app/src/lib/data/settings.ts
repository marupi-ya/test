import "server-only";

import { createClient } from "@/lib/supabase/server";
import { SETTING_KEYS } from "@/lib/constants";

export type AppSettings = {
  adminCanEditRecords: boolean;
  trashRetentionDays: number;
};

export const DEFAULT_APP_SETTINGS: AppSettings = {
  adminCanEditRecords: false,
  trashRetentionDays: 30,
};

/** システム設定を取得する（未設定の場合は初期値） */
export async function fetchAppSettings(): Promise<AppSettings> {
  const supabase = await createClient();
  const { data } = await supabase.from("app_settings").select("key,value");
  const map = new Map((data ?? []).map((row) => [row.key as string, row.value]));

  return {
    adminCanEditRecords: map.get(SETTING_KEYS.adminCanEditRecords) === true,
    trashRetentionDays: Number(map.get(SETTING_KEYS.trashRetentionDays) ?? DEFAULT_APP_SETTINGS.trashRetentionDays),
  };
}

/** 担当者メールアドレスの部分一致から user_id を解決する（管理者検索用） */
export async function resolveUserIdsByEmail(email: string): Promise<string[]> {
  const keyword = email.replace(/[%,()"'\\]/g, "").trim();
  if (!keyword) return [];
  const supabase = await createClient();
  const { data } = await supabase.from("profiles").select("id").ilike("email", `%${keyword}%`).limit(200);
  return (data ?? []).map((row) => row.id as string);
}
