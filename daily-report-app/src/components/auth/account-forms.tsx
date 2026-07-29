"use client";

import * as React from "react";
import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { FieldError } from "@/components/ui/form-field";
import { IDLE_STATE, type ActionState } from "@/lib/actions/types";

function SubmitButton({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" loading={pending}>
      {label}
    </Button>
  );
}

/** 状態が変わったらトーストで通知する */
function useToastOnChange(state: ActionState) {
  const previous = React.useRef(state);
  React.useEffect(() => {
    if (previous.current === state) return;
    previous.current = state;
    if (state.status === "success" && state.message) toast.success(state.message);
    if (state.status === "error" && state.message) toast.error(state.message);
  }, [state]);
}

export function ProfileForm({
  action,
  defaultName,
}: {
  action: (prev: ActionState, formData: FormData) => Promise<ActionState>;
  defaultName: string;
}) {
  const [state, formAction] = useActionState(action, IDLE_STATE);
  useToastOnChange(state);

  return (
    <form action={formAction} className="space-y-4" noValidate>
      <div className="space-y-1.5">
        <label htmlFor="displayName" className="block text-sm font-semibold text-slate-700">
          氏名
        </label>
        <Input
          id="displayName"
          name="displayName"
          defaultValue={defaultName}
          maxLength={100}
          required
          className="max-w-sm"
          aria-invalid={Boolean(state.fieldErrors?.displayName)}
        />
        <FieldError message={state.fieldErrors?.displayName} />
      </div>
      <SubmitButton label="変更を保存" />
    </form>
  );
}

export function ChangePasswordForm({
  action,
}: {
  action: (prev: ActionState, formData: FormData) => Promise<ActionState>;
}) {
  const [state, formAction] = useActionState(action, IDLE_STATE);
  useToastOnChange(state);

  return (
    <form action={formAction} className="max-w-sm space-y-4" noValidate>
      <div className="space-y-1.5">
        <label htmlFor="currentPassword" className="block text-sm font-semibold text-slate-700">
          現在のパスワード
        </label>
        <PasswordInput
          id="currentPassword"
          name="currentPassword"
          autoComplete="current-password"
          required
          aria-invalid={Boolean(state.fieldErrors?.currentPassword)}
        />
        <FieldError message={state.fieldErrors?.currentPassword} />
      </div>
      <div className="space-y-1.5">
        <label htmlFor="newPassword" className="block text-sm font-semibold text-slate-700">
          新しいパスワード
        </label>
        <PasswordInput
          id="newPassword"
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
