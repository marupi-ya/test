"use client";

import * as React from "react";
import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { FieldError } from "@/components/ui/form-field";
import { IDLE_STATE, type ActionState } from "@/lib/actions/types";

function SubmitButton({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" size="lg" className="w-full" loading={pending}>
      {label}
    </Button>
  );
}

/** パスワード再設定メールの送信フォーム */
export function ForgotPasswordForm({
  action,
}: {
  action: (prev: ActionState, formData: FormData) => Promise<ActionState>;
}) {
  const [state, formAction] = useActionState(action, IDLE_STATE);

  if (state.status === "success") {
    return (
      <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-4 text-sm text-emerald-800">
        <p className="flex items-center gap-2 font-bold">
          <CheckCircle2 className="size-5" aria-hidden="true" />
          送信しました
        </p>
        <p className="mt-1.5 leading-relaxed">{state.message}</p>
      </div>
    );
  }

  return (
    <form action={formAction} className="space-y-5" noValidate>
      {state.status === "error" ? (
        <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {state.message}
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
          autoComplete="username"
          placeholder="you@example.com"
          required
          aria-invalid={Boolean(state.fieldErrors?.email)}
        />
        <FieldError message={state.fieldErrors?.email} />
      </div>
      <SubmitButton label="再設定メールを送信" />
    </form>
  );
}

/** 新しいパスワードの設定フォーム */
export function ResetPasswordForm({
  action,
}: {
  action: (prev: ActionState, formData: FormData) => Promise<ActionState>;
}) {
  const [state, formAction] = useActionState(action, IDLE_STATE);

  if (state.status === "success") {
    return (
      <div className="space-y-4">
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-4 text-sm text-emerald-800">
          <p className="flex items-center gap-2 font-bold">
            <CheckCircle2 className="size-5" aria-hidden="true" />
            変更が完了しました
          </p>
          <p className="mt-1.5">{state.message}</p>
        </div>
        <Button asChild size="lg" className="w-full">
          <a href="/login">ログイン画面へ</a>
        </Button>
      </div>
    );
  }

  return (
    <form action={formAction} className="space-y-5" noValidate>
      {state.status === "error" ? (
        <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {state.message}
        </div>
      ) : null}
      <div className="space-y-1.5">
        <label htmlFor="password" className="block text-sm font-semibold text-slate-700">
          新しいパスワード
        </label>
        <PasswordInput
          id="password"
          name="password"
          autoComplete="new-password"
          required
          aria-invalid={Boolean(state.fieldErrors?.password)}
        />
        <FieldError message={state.fieldErrors?.password} />
        <p className="text-xs text-slate-500">8文字以上で設定してください。</p>
      </div>
      <div className="space-y-1.5">
        <label htmlFor="passwordConfirm" className="block text-sm font-semibold text-slate-700">
          新しいパスワード（確認）
        </label>
        <PasswordInput
          id="passwordConfirm"
          name="passwordConfirm"
          autoComplete="new-password"
          required
          aria-invalid={Boolean(state.fieldErrors?.passwordConfirm)}
        />
        <FieldError message={state.fieldErrors?.passwordConfirm} />
      </div>
      <SubmitButton label="パスワードを変更" />
    </form>
  );
}
