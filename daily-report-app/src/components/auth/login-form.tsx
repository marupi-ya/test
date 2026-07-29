"use client";

import * as React from "react";
import Link from "next/link";
import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { FieldError } from "@/components/ui/form-field";
import { IDLE_STATE, type ActionState } from "@/lib/actions/types";

function SubmitButton({ label }: { label: string }) {
  const { pending } = useFormStatus();
  // 送信中はボタンを無効化し、二重送信を防ぐ
  return (
    <Button type="submit" size="lg" className="w-full" loading={pending}>
      {label}
    </Button>
  );
}

export function LoginForm({
  action,
  admin = false,
  redirectTo,
  initialError,
}: {
  action: (prev: ActionState, formData: FormData) => Promise<ActionState>;
  admin?: boolean;
  redirectTo?: string;
  initialError?: string;
}) {
  const [state, formAction] = useActionState(action, IDLE_STATE);
  const message = state.status === "error" ? state.message : initialError;

  return (
    <form action={formAction} className="space-y-5" noValidate>
      {redirectTo ? <input type="hidden" name="redirect" value={redirectTo} /> : null}

      {message ? (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700"
        >
          {message}
        </div>
      ) : null}

      <div className="space-y-1.5">
        <label htmlFor="email" className="block text-sm font-semibold text-slate-700">
          メールアドレス
        </label>
        <Input
          id="email"
          name="email"
          type="email"
          inputMode="email"
          autoComplete="username"
          placeholder="you@example.com"
          required
          aria-invalid={Boolean(state.fieldErrors?.email)}
          aria-describedby={state.fieldErrors?.email ? "email-error" : undefined}
        />
        <FieldError id="email-error" message={state.fieldErrors?.email} />
      </div>

      <div className="space-y-1.5">
        <label htmlFor="password" className="block text-sm font-semibold text-slate-700">
          パスワード
        </label>
        <PasswordInput
          id="password"
          name="password"
          autoComplete="current-password"
          placeholder="パスワードを入力"
          required
          aria-invalid={Boolean(state.fieldErrors?.password)}
          aria-describedby={state.fieldErrors?.password ? "password-error" : undefined}
        />
        <FieldError id="password-error" message={state.fieldErrors?.password} />
      </div>

      <SubmitButton label={admin ? "管理者としてログイン" : "ログイン"} />

      <div className="flex flex-col gap-2 text-center text-sm">
        <Link href="/forgot-password" className="font-medium text-brand-700 hover:underline">
          パスワードをお忘れの方
        </Link>
        <p className="text-xs text-slate-500">
          ログイン状態はブラウザを閉じても保持されます。共用端末では必ずログアウトしてください。
        </p>
      </div>
    </form>
  );
}
