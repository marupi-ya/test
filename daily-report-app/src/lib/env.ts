/**
 * 環境変数の取り出し口。
 * 秘密情報はソースコードに直接書かず、必ず環境変数から読み込む。
 */

export function getSupabaseUrl(): string {
  const value = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!value) {
    throw new Error("環境変数 NEXT_PUBLIC_SUPABASE_URL が設定されていません。");
  }
  return value;
}

export function getSupabaseAnonKey(): string {
  const value = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!value) {
    throw new Error("環境変数 NEXT_PUBLIC_SUPABASE_ANON_KEY が設定されていません。");
  }
  return value;
}

/** Service Role Key はサーバー専用。クライアントへ渡してはいけない。 */
export function getServiceRoleKey(): string {
  const value = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!value) {
    throw new Error("環境変数 SUPABASE_SERVICE_ROLE_KEY が設定されていません。");
  }
  return value;
}

export function getAppUrl(): string {
  return process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
}

export function isSupabaseConfigured(): boolean {
  return Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
}
