import type { Metadata } from "next";
import Link from "next/link";
import { AuthShell } from "@/components/auth/auth-shell";
import { ResetPasswordForm } from "@/components/auth/simple-auth-form";
import { updatePasswordAction } from "@/lib/actions/auth";
import { getSessionContext } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/env";

export const metadata: Metadata = { title: "新しいパスワードの設定" };

export const dynamic = "force-dynamic";

export default async function ResetPasswordPage() {
  const context = isSupabaseConfigured() ? await getSessionContext() : null;

  return (
    <AuthShell
      title="新しいパスワードの設定"
      description={
        context
          ? "新しいパスワードを入力してください。"
          : "メールに記載されたリンクからアクセスしてください。"
      }
      footer={
        <Link href="/login" className="font-medium text-slate-600 hover:underline">
          ログイン画面へ戻る
        </Link>
      }
    >
      {context ? (
        <ResetPasswordForm action={updatePasswordAction} />
      ) : (
        <div
          role="alert"
          className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800"
        >
          再設定用リンクが確認できませんでした。お手数ですが、
          <Link href="/forgot-password" className="font-semibold underline">
            パスワード再設定
          </Link>
          からもう一度お手続きください。
        </div>
      )}
    </AuthShell>
  );
}
