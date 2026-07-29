import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthShell } from "@/components/auth/auth-shell";
import { LoginForm } from "@/components/auth/login-form";
import { signInAdminAction } from "@/lib/actions/auth";
import { getSessionContext } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/env";
import { LOGIN_ERROR_MESSAGES } from "@/lib/auth-messages";

export const metadata: Metadata = { title: "管理者ログイン" };

export const dynamic = "force-dynamic";

export default async function AdminLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; redirect?: string }>;
}) {
  const params = await searchParams;

  if (isSupabaseConfigured() && !params.error) {
    const context = await getSessionContext();
    if (context?.profile.is_active && context.profile.role === "admin") {
      redirect("/admin");
    }
  }

  return (
    <AuthShell
      admin
      title="管理者ログイン"
      description="管理者アカウントでログインしてください。担当者アカウントではログインできません。"
      footer={
        <Link href="/login" className="font-medium text-slate-600 hover:underline">
          担当者の方はこちら
        </Link>
      }
    >
      <LoginForm
        action={signInAdminAction}
        admin
        redirectTo={params.redirect}
        initialError={params.error ? LOGIN_ERROR_MESSAGES[params.error] : undefined}
      />
    </AuthShell>
  );
}
