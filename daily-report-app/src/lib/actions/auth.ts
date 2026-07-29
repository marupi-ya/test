"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getAppUrl } from "@/lib/env";
import { getSessionContext, writeAuditLog } from "@/lib/auth";
import {
  changePasswordSchema,
  forgotPasswordSchema,
  loginSchema,
  profileSchema,
  resetPasswordSchema,
} from "@/lib/validations/auth";
import { errorState, successState, toFieldErrors, type ActionState } from "@/lib/actions/types";
import type { Profile } from "@/types/database";

/** ログイン画面の種類 */
type LoginKind = "user" | "admin";

async function signInWith(kind: LoginKind, formData: FormData): Promise<ActionState | never> {
  const parsed = loginSchema.safeParse({
    email: String(formData.get("email") ?? ""),
    password: String(formData.get("password") ?? ""),
  });
  if (!parsed.success) {
    return errorState("入力内容をご確認ください", toFieldErrors(parsed.error.issues));
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  });

  // 具体的な失敗理由（アカウントの有無など）は返さない
  if (error || !data.user) {
    return errorState("メールアドレスまたはパスワードが正しくありません。");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("id,role,is_active,display_name")
    .eq("id", data.user.id)
    .maybeSingle<Pick<Profile, "id" | "role" | "is_active" | "display_name">>();

  if (!profile) {
    await supabase.auth.signOut();
    return errorState("アカウント情報を取得できませんでした。管理者へお問い合わせください。");
  }

  if (!profile.is_active) {
    await supabase.auth.signOut();
    return errorState("このアカウントは利用停止中です。管理者へお問い合わせください。");
  }

  if (kind === "admin" && profile.role !== "admin") {
    await supabase.auth.signOut();
    return errorState("管理者アカウントではありません。担当者用のログイン画面をご利用ください。");
  }

  await supabase.from("profiles").update({ last_login_at: new Date().toISOString() }).eq("id", profile.id);
  await writeAuditLog({
    action: "login",
    targetType: "profile",
    targetId: profile.id,
    metadata: { kind },
  });

  const redirectTo = String(formData.get("redirect") ?? "");
  const isSafeRedirect = redirectTo.startsWith("/") && !redirectTo.startsWith("//");
  const fallback = profile.role === "admin" && kind === "admin" ? "/admin" : "/dashboard";
  redirect(isSafeRedirect ? redirectTo : fallback);
}

export async function signInUserAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  return signInWith("user", formData);
}

export async function signInAdminAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  return signInWith("admin", formData);
}

export async function signOutAction(): Promise<void> {
  const context = await getSessionContext();
  await writeAuditLog({
    action: "logout",
    targetType: "profile",
    targetId: context?.userId ?? null,
  });
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect(context?.profile.role === "admin" ? "/admin/login" : "/login");
}

export async function requestPasswordResetAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = forgotPasswordSchema.safeParse({ email: String(formData.get("email") ?? "") });
  if (!parsed.success) {
    return errorState("入力内容をご確認ください", toFieldErrors(parsed.error.issues));
  }

  const supabase = await createClient();
  await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: `${getAppUrl()}/auth/callback?next=/reset-password`,
  });

  // アカウントの存在有無が分からないよう、常に同じメッセージを返す
  return successState(
    "パスワード再設定用のメールを送信しました。メールが届かない場合は、迷惑メールフォルダをご確認ください。",
  );
}

export async function updatePasswordAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = resetPasswordSchema.safeParse({
    password: String(formData.get("password") ?? ""),
    passwordConfirm: String(formData.get("passwordConfirm") ?? ""),
  });
  if (!parsed.success) {
    return errorState("入力内容をご確認ください", toFieldErrors(parsed.error.issues));
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return errorState("再設定用リンクの有効期限が切れています。もう一度お手続きください。");
  }

  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) {
    return errorState("パスワードを変更できませんでした。しばらくしてから再度お試しください。");
  }

  await writeAuditLog({ action: "password_change", targetType: "profile", targetId: user.id });
  return successState("パスワードを変更しました。新しいパスワードでログインしてください。");
}

export async function changePasswordAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = changePasswordSchema.safeParse({
    currentPassword: String(formData.get("currentPassword") ?? ""),
    password: String(formData.get("password") ?? ""),
    passwordConfirm: String(formData.get("passwordConfirm") ?? ""),
  });
  if (!parsed.success) {
    return errorState("入力内容をご確認ください", toFieldErrors(parsed.error.issues));
  }

  const context = await getSessionContext();
  if (!context) return errorState("セッションの有効期限が切れました。再度ログインしてください。");

  const supabase = await createClient();
  // 現在のパスワードを検証する
  const { error: verifyError } = await supabase.auth.signInWithPassword({
    email: context.email,
    password: parsed.data.currentPassword,
  });
  if (verifyError) {
    return errorState("現在のパスワードが正しくありません", {
      currentPassword: "現在のパスワードが正しくありません",
    });
  }

  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) {
    return errorState("パスワードを変更できませんでした。しばらくしてから再度お試しください。");
  }

  await writeAuditLog({ action: "password_change", targetType: "profile", targetId: context.userId });
  return successState("パスワードを変更しました");
}

export async function updateProfileAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = profileSchema.safeParse({ displayName: String(formData.get("displayName") ?? "") });
  if (!parsed.success) {
    return errorState("入力内容をご確認ください", toFieldErrors(parsed.error.issues));
  }

  const context = await getSessionContext();
  if (!context) return errorState("セッションの有効期限が切れました。再度ログインしてください。");

  const supabase = await createClient();
  const { error } = await supabase
    .from("profiles")
    .update({ display_name: parsed.data.displayName.trim() })
    .eq("id", context.userId);

  if (error) return errorState("プロフィールを更新できませんでした。");

  revalidatePath("/settings");
  return successState("プロフィールを更新しました");
}
