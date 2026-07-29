import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthShell } from "@/components/auth/auth-shell";
import { LoginForm } from "@/components/auth/login-form";
import { signInUserAction } from "@/lib/actions/auth";
import { getSessionContext } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/env";
import { LOGIN_ERROR_MESSAGES } from "@/lib/auth-messages";

export const metadata: Metadata = { title: "ログイン" };

export const dynamic = "force-dynamic";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; redirect?: string }>;
}) {
  const params = await searchParams;

  if (isSupabaseConfigured() && !params.error) {
    const context = await getSessionContext();
    if (context?.profile.is_active) {
      redirect(context.profile.role === "admin" ? "/admin" : "/dashboard");
    }
  }

  return (
    <AuthShell
      title="担当者ログイン"
      description="メールアドレスとパスワードを入力してください。"
      footer={
        <Link href="/admin/login" className="font-medium text-slate-600 hover:underline">
          管理者の方はこちら
        </Link>
      }
    >
      <LoginForm
        action={signInUserAction}
        redirectTo={params.redirect}
        initialError={params.error ? LOGIN_ERROR_MESSAGES[params.error] : undefined}
      />
    </AuthShell>
  );
}
