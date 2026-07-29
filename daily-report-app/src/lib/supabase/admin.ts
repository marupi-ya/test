import "server-only";

import { createClient } from "@supabase/supabase-js";
import { getServiceRoleKey, getSupabaseUrl } from "@/lib/env";

/**
 * Service Role Key を使う管理用クライアント。
 * RLS を迂回するため、**必ずサーバー側で管理者権限を検証したあとにのみ**使用すること。
 * クライアントコンポーネントから import してはいけない。
 */
export function createAdminClient() {
  return createClient(getSupabaseUrl(), getServiceRoleKey(), {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}
