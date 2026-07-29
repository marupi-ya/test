"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ArrowDown, ArrowUp, Check, Pencil, Plus, Ban } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { FieldError } from "@/components/ui/form-field";
import {
  createNameOptionAction,
  moveNameOptionAction,
  renameNameOptionAction,
  toggleNameOptionAction,
} from "@/lib/actions/master-data";
import { OPTION_KIND_LABELS, type OptionKind } from "@/lib/validations/master-data";
import { MAX_LENGTH } from "@/lib/constants";
import type { NameOption } from "@/types/database";

export function OptionManager({ kind, options }: { kind: OptionKind; options: NameOption[] }) {
  const router = useRouter();
  const label = OPTION_KIND_LABELS[kind];

  const [newName, setNewName] = React.useState("");
  const [error, setError] = React.useState<string | undefined>();
  const [pending, setPending] = React.useState(false);
  const [editing, setEditing] = React.useState<NameOption | null>(null);
  const [editName, setEditName] = React.useState("");
  const [editError, setEditError] = React.useState<string | undefined>();
  const [toggleTarget, setToggleTarget] = React.useState<NameOption | null>(null);

  async function handleAdd(event: React.FormEvent) {
    event.preventDefault();
    if (pending) return;
    const name = newName.trim();
    if (!name) {
      setError("名称を入力してください");
      return;
    }
    setPending(true);
    setError(undefined);
    const result = await createNameOptionAction({ kind, name });
    setPending(false);
    if (result.status === "success") {
      toast.success(result.message ?? "追加しました");
      setNewName("");
      router.refresh();
    } else {
      setError(result.message);
      toast.error(result.message ?? "追加できませんでした");
    }
  }

  async function handleRename() {
    if (!editing || pending) return;
    const name = editName.trim();
    if (!name) {
      setEditError("名称を入力してください");
      return;
    }
    setPending(true);
    setEditError(undefined);
    const result = await renameNameOptionAction({ kind, id: editing.id, name });
    setPending(false);
    if (result.status === "success") {
      toast.success(result.message ?? "変更しました");
      setEditing(null);
      router.refresh();
    } else {
      setEditError(result.message);
    }
  }

  async function handleToggle() {
    if (!toggleTarget || pending) return;
    setPending(true);
    const result = await toggleNameOptionAction({
      kind,
      id: toggleTarget.id,
      isActive: !toggleTarget.is_active,
    });
    setPending(false);
    setToggleTarget(null);
    if (result.status === "success") {
      toast.success(result.message ?? "変更しました");
      router.refresh();
    } else {
      toast.error(result.message ?? "変更できませんでした");
    }
  }

  async function handleMove(option: NameOption, direction: "up" | "down") {
    if (pending) return;
    setPending(true);
    const result = await moveNameOptionAction({ kind, id: option.id, direction });
    setPending(false);
    if (result.status === "success") router.refresh();
    else toast.error(result.message ?? "並び替えできませんでした");
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{label}候補</CardTitle>
        <CardDescription>
          活動記録の入力画面で選択できる{label}の候補です。あなた専用の候補で、他の担当者とは共有されません。
        </CardDescription>
      </CardHeader>
      <CardContent className="pt-0">
        <form onSubmit={handleAdd} className="mb-5 space-y-2">
          <div className="flex flex-col gap-2 sm:flex-row">
            <label htmlFor={`new-${kind}`} className="sr-only">
              {label}候補を追加
            </label>
            <Input
              id={`new-${kind}`}
              value={newName}
              maxLength={MAX_LENGTH.name}
              onChange={(event) => setNewName(event.target.value)}
              placeholder={`${label}を入力して追加`}
              aria-invalid={Boolean(error)}
            />
            <Button type="submit" loading={pending} className="sm:w-32">
              <Plus aria-hidden="true" />
              追加
            </Button>
          </div>
          <FieldError message={error} />
        </form>

        {options.length === 0 ? (
          <p className="rounded-xl border border-dashed border-line bg-surface px-4 py-8 text-center text-sm text-slate-500">
            候補がまだありません。上の入力欄から追加してください。
          </p>
        ) : (
          <ul className="divide-y divide-line rounded-xl border border-line">
            {options.map((option, index) => (
              <li key={option.id} className="flex flex-wrap items-center gap-2 px-3 py-2.5">
                <span className="w-6 text-center text-xs text-slate-400">{index + 1}</span>
                <span
                  className={
                    option.is_active
                      ? "flex-1 text-[15px] text-slate-800"
                      : "flex-1 text-[15px] text-slate-400 line-through"
                  }
                >
                  {option.name}
                </span>
                {!option.is_active ? (
                  <Badge className="border-slate-300 bg-slate-100 text-slate-600">利用停止</Badge>
                ) : null}
                <div className="flex items-center gap-1">
                  <IconButton
                    label="上へ移動"
                    onClick={() => handleMove(option, "up")}
                    disabled={index === 0 || pending}
                  >
                    <ArrowUp className="size-4" aria-hidden="true" />
                  </IconButton>
                  <IconButton
                    label="下へ移動"
                    onClick={() => handleMove(option, "down")}
                    disabled={index === options.length - 1 || pending}
                  >
                    <ArrowDown className="size-4" aria-hidden="true" />
                  </IconButton>
                  <IconButton
                    label={`${option.name} の名称を変更`}
                    onClick={() => {
                      setEditing(option);
                      setEditName(option.name);
                      setEditError(undefined);
                    }}
                  >
                    <Pencil className="size-4" aria-hidden="true" />
                  </IconButton>
                  <IconButton
                    label={option.is_active ? `${option.name} を利用停止` : `${option.name} を再有効化`}
                    onClick={() => setToggleTarget(option)}
                  >
                    {option.is_active ? (
                      <Ban className="size-4" aria-hidden="true" />
                    ) : (
                      <Check className="size-4" aria-hidden="true" />
                    )}
                  </IconButton>
                </div>
              </li>
            ))}
          </ul>
        )}
      </CardContent>

      <Dialog open={Boolean(editing)} onOpenChange={(open) => !open && setEditing(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{label}候補の名称変更</DialogTitle>
          </DialogHeader>
          <div className="space-y-2">
            <label htmlFor={`edit-${kind}`} className="block text-sm font-semibold text-slate-700">
              名称
            </label>
            <Input
              id={`edit-${kind}`}
              value={editName}
              maxLength={MAX_LENGTH.name}
              onChange={(event) => setEditName(event.target.value)}
              aria-invalid={Boolean(editError)}
            />
            <FieldError message={editError} />
            <p className="text-xs text-slate-500">
              名称を変更すると、この候補を使用している過去の活動記録の表示も変更されます。
            </p>
          </div>
          <DialogFooter>
            <Button variant="secondary" onClick={() => setEditing(null)} disabled={pending}>
              キャンセル
            </Button>
            <Button onClick={handleRename} loading={pending}>
              変更する
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(toggleTarget)}
        onOpenChange={(open) => !open && setToggleTarget(null)}
        title={toggleTarget?.is_active ? `${label}候補の利用停止` : `${label}候補の再有効化`}
        description={
          toggleTarget?.is_active
            ? "利用停止にすると、新しい活動記録のプルダウンには表示されなくなります。過去の活動記録の表示は変わりません。"
            : "再有効化すると、新しい活動記録のプルダウンに再び表示されます。"
        }
        confirmLabel={toggleTarget?.is_active ? "利用停止にする" : "再有効化する"}
        destructive={toggleTarget?.is_active}
        loading={pending}
        onConfirm={handleToggle}
      />
    </Card>
  );
}

function IconButton({
  label,
  onClick,
  disabled,
  children,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      title={label}
      className="flex size-9 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800 disabled:opacity-30"
    >
      {children}
    </button>
  );
}
