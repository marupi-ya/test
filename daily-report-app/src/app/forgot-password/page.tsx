import type { Metadata } from "next";
import Link from "next/link";
import { AuthShell } from "@/components/auth/auth-shell";
import { ForgotPasswordForm } from "@/components/auth/simple-auth-form";
import { requestPasswordResetAction } from "@/lib/actions/auth";

export const metadata: Metadata = { title: "パスワード再設定" };

export default function ForgotPasswordPage() {
  return (
    <AuthShell
      title="パスワード再設定"
      description="登録済みのメールアドレスあてに、再設定用のリンクをお送りします。"
      footer={
        <Link href="/login" className="font-medium text-slate-600 hover:underline">
          ログイン画面へ戻る
        </Link>
      }
    >
      <ForgotPasswordForm action={requestPasswordResetAction} />
    </AuthShell>
  );
}
