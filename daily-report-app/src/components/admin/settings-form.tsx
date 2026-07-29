"use client";

import * as React from "react";
import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FieldError } from "@/components/ui/form-field";
import { updateAppSettingsAction } from "@/lib/actions/admin";
import { IDLE_STATE, type ActionState } from "@/lib/actions/types";

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" loading={pending}>
      設定を保存
    </Button>
  );
}

export function AppSettingsForm({
  adminCanEditRecords,
  trashRetentionDays,
}: {
  adminCanEditRecords: boolean;
  trashRetentionDays: number;
}) {
  const [state, formAction] = useActionState(updateAppSettingsAction, IDLE_STATE);
  const previous = React.useRef<ActionState>(state);

  React.useEffect(() => {
    if (previous.current === state) return;
    previous.current = state;
    if (state.status === "success") toast.success(state.message ?? "保存しました");
    if (state.status === "error") toast.error(state.message ?? "保存できませんでした");
  }, [state]);

  return (
    <form action={formAction} className="space-y-6" noValidate>
      <div className="rounded-xl border border-line p-4">
        <label className="flex cursor-pointer items-start gap-3">
          <input
            type="checkbox"
            name="adminCanEditRecords"
            defaultChecked={adminCanEditRecords}
            className="mt-1 size-5 rounded border-slate-300 text-brand-600"
          />
          <span>
            <span className="block text-[15px] font-semibold text-slate-800">
              管理者が担当者の活動記録を編集できるようにする
            </span>
            <span className="mt-1 block text-sm text-slate-500">
              初期設定では無効（管理者は閲覧のみ）です。有効にすると、管理者が全担当者の活動記録を編集・削除できるようになります。
              この設定はデータベースのアクセス制御（RLS）にも反映されます。
            </span>
          </span>
        </label>
      </div>

      <div className="space-y-1.5">
        <label htmlFor="trashRetentionDays" className="block text-sm font-semibold text-slate-700">
          削除済みデータの保持日数
        </label>
        <Input
          id="trashRetentionDays"
          name="trashRetentionDays"
          type="number"
          min={1}
          max={365}
          defaultValue={trashRetentionDays}
          className="max-w-[160px]"
        />
        <FieldError message={state.fieldErrors?.trashRetentionDays} />
        <p className="text-xs text-slate-500">
          活動記録は論理削除され、この日数のあいだは管理者が復元できます。
        </p>
      </div>

      <SubmitButton />
    </form>
  );
}
