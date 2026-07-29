import "server-only";

import { redirect } from "next/navigation";
import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import type { Profile } from "@/types/database";

export type SessionContext = {
  userId: string;
  email: string;
  profile: Profile;
};

/**
 * ログイン中のユーザーとプロフィールを取得する。
 * `auth.getUser()` は Supabase 側でトークンを検証するため、Cookie の改ざんでは突破できない。
 */
export const getSessionContext = cache(async (): Promise<SessionContext | null> => {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .maybeSingle<Profile>();

  if (!profile) return null;
  return { userId: user.id, email: user.email ?? profile.email, profile };
});

/** ログイン必須。未ログイン・利用停止アカウントはログイン画面へ戻す。 */
export async function requireUser(): Promise<SessionContext> {
  const context = await getSessionContext();
  if (!context) redirect("/login?error=session");
  if (!context.profile.is_active) {
    const supabase = await createClient();
    await supabase.auth.signOut();
    redirect("/login?error=inactive");
  }
  return context;
}

/** 管理者必須。サーバー側で role を検証する（画面表示だけの判定にしない）。 */
export async function requireAdmin(): Promise<SessionContext> {
  const context = await getSessionContext();
  if (!context) redirect("/admin/login?error=session");
  if (!context.profile.is_active) {
    const supabase = await createClient();
    await supabase.auth.signOut();
    redirect("/admin/login?error=inactive");
  }
  if (context.profile.role !== "admin") redirect("/dashboard?error=forbidden");
  return context;
}

/** 一般担当者向けページ。管理者がアクセスした場合も自分のデータとして扱える。 */
export async function requireActiveProfile(): Promise<SessionContext> {
  return requireUser();
}

/** 操作履歴（audit_logs）を記録する。失敗しても本処理は継続する。 */
export async function writeAuditLog(params: {
  action: string;
  targetType?: string | null;
  targetId?: string | null;
  metadata?: Record<string, unknown> | null;
}): Promise<void> {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;
    await supabase.from("audit_logs").insert({
      user_id: user.id,
      action: params.action,
      target_type: params.targetType ?? null,
      target_id: params.targetId ?? null,
      metadata: params.metadata ?? null,
    });
  } catch {
    // 監査ログの失敗で業務処理を止めない
  }
}
