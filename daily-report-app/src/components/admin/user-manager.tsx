"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { toast } from "sonner";
import { Ban, Check, Pencil, UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, NativeSelect } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { FieldError } from "@/components/ui/form-field";
import { createUserAction, toggleUserActiveAction, updateUserAction } from "@/lib/actions/admin";
import { IDLE_STATE, type ActionState } from "@/lib/actions/types";
import { formatDateTime } from "@/lib/format";

export type AdminUserRow = {
  id: string;
  display_name: string;
  email: string;
  role: string;
  is_active: boolean;
  last_login_at: string | null;
  record_count: number;
};

function SubmitButton({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" loading={pending}>
      {label}
    </Button>
  );
}

export function UserManager({ users, currentUserId }: { users: AdminUserRow[]; currentUserId: string }) {
  const router = useRouter();
  const [createOpen, setCreateOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<AdminUserRow | null>(null);
  const [toggleTarget, setToggleTarget] = React.useState<AdminUserRow | null>(null);
  const [pending, setPending] = React.useState(false);

  const [createState, createFormAction] = useActionState(createUserAction, IDLE_STATE);
  const [updateState, updateFormAction] = useActionState(updateUserAction, IDLE_STATE);
  const [method, setMethod] = React.useState<"password" | "invite">("password");

  useResultEffect(createState, () => {
    setCreateOpen(false);
    router.refresh();
  });
  useResultEffect(updateState, () => {
    setEditing(null);
    router.refresh();
  });

  async function handleToggle() {
    if (!toggleTarget) return;
    setPending(true);
    const result = await toggleUserActiveAction({
      userId: toggleTarget.id,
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

  return (
    <>
      <div className="mb-4 flex justify-end">
        <Button onClick={() => setCreateOpen(true)}>
          <UserPlus aria-hidden="true" />
          担当者を追加
        </Button>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-line bg-white shadow-[0_1px_3px_rgba(15,23,42,0.06)]">
        <table className="w-full min-w-[860px] border-collapse text-sm">
          <thead>
            <tr className="border-b border-line bg-surface text-left text-xs font-bold text-slate-600">
              <th className="px-4 py-3">氏名</th>
              <th className="px-4 py-3">メールアドレス</th>
              <th className="px-4 py-3">権限</th>
              <th className="px-4 py-3">利用状態</th>
              <th className="px-4 py-3 text-right">活動記録</th>
              <th className="px-4 py-3">最終ログイン</th>
              <th className="px-4 py-3 text-right">操作</th>
            </tr>
          </thead>
          <tbody>
            {users.map((user) => (
              <tr key={user.id} className="border-b border-line last:border-b-0 hover:bg-surface">
                <td className="px-4 py-3 font-medium text-slate-800">{user.display_name || "—"}</td>
                <td className="px-4 py-3 text-slate-600">{user.email}</td>
                <td className="px-4 py-3">
                  <Badge
                    className={
                      user.role === "admin"
                        ? "border-slate-700 bg-slate-800 text-white"
                        : "border-brand-200 bg-brand-50 text-brand-700"
                    }
                  >
                    {user.role === "admin" ? "管理者" : "一般担当者"}
                  </Badge>
                </td>
                <td className="px-4 py-3">
                  <Badge
                    className={
                      user.is_active
                        ? "border-emerald-300 bg-emerald-50 text-emerald-700"
                        : "border-slate-300 bg-slate-100 text-slate-600"
                    }
                  >
                    {user.is_active ? "利用中" : "利用停止"}
                  </Badge>
                </td>
                <td className="px-4 py-3 text-right tabular-nums">
                  <Link
                    href={`/admin/activities?userId=${user.id}`}
                    className="font-semibold text-brand-700 hover:underline"
                  >
                    {user.record_count}件
                  </Link>
                </td>
                <td className="px-4 py-3 text-slate-600">{formatDateTime(user.last_login_at)}</td>
                <td className="px-4 py-3">
                  <div className="flex justify-end gap-1.5">
                    <Button size="sm" variant="secondary" onClick={() => setEditing(user)}>
                      <Pencil aria-hidden="true" />
                      編集
                    </Button>
                    <Button
                      size="sm"
                      variant={user.is_active ? "danger" : "secondary"}
                      disabled={user.id === currentUserId}
                      title={user.id === currentUserId ? "自分自身のアカウントは変更できません" : undefined}
                      onClick={() => setToggleTarget(user)}
                    >
                      {user.is_active ? (
                        <>
                          <Ban aria-hidden="true" />
                          利用停止
                        </>
                      ) : (
                        <>
                          <Check aria-hidden="true" />
                          再有効化
                        </>
                      )}
                    </Button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* 新規作成 */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>担当者アカウントの新規作成</DialogTitle>
            <DialogDescription>
              初期パスワードを設定するか、招待メールを送信できます。
            </DialogDescription>
          </DialogHeader>
          <form action={createFormAction} className="space-y-4" noValidate>
            {createState.status === "error" ? (
              <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
                {createState.message}
              </div>
            ) : null}
            <div className="space-y-1.5">
              <label htmlFor="displayName" className="block text-sm font-semibold text-slate-700">
                氏名
              </label>
              <Input id="displayName" name="displayName" required maxLength={100} />
              <FieldError message={createState.fieldErrors?.displayName} />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="email" className="block text-sm font-semibold text-slate-700">
                メールアドレス
              </label>
              <Input id="email" name="email" type="email" required />
              <FieldError message={createState.fieldErrors?.email} />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="method" className="block text-sm font-semibold text-slate-700">
                初期設定の方法
              </label>
              <NativeSelect
                id="method"
                name="method"
                value={method}
                onChange={(event) => setMethod(event.target.value as "password" | "invite")}
              >
                <option value="password">初期パスワードを設定する</option>
                <option value="invite">招待メールを送信する</option>
              </NativeSelect>
            </div>
            {method === "password" ? (
              <div className="space-y-1.5">
                <label htmlFor="password" className="block text-sm font-semibold text-slate-700">
                  初期パスワード
                </label>
                <PasswordInput id="password" name="password" autoComplete="new-password" />
                <FieldError message={createState.fieldErrors?.password} />
                <p className="text-xs text-slate-500">
                  8文字以上。担当者には初回ログイン後の変更を案内してください。
                </p>
              </div>
            ) : null}
            <div className="space-y-1.5">
              <label htmlFor="role" className="block text-sm font-semibold text-slate-700">
                権限
              </label>
              <NativeSelect id="role" name="role" defaultValue="user">
                <option value="user">一般担当者</option>
                <option value="admin">管理者</option>
              </NativeSelect>
            </div>
            <DialogFooter>
              <Button type="button" variant="secondary" onClick={() => setCreateOpen(false)}>
                キャンセル
              </Button>
              <SubmitButton label="作成する" />
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* 編集 */}
      <Dialog open={Boolean(editing)} onOpenChange={(open) => !open && setEditing(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>担当者情報の編集</DialogTitle>
            <DialogDescription>{editing?.email}</DialogDescription>
          </DialogHeader>
          <form action={updateFormAction} className="space-y-4" noValidate>
            <input type="hidden" name="userId" value={editing?.id ?? ""} />
            {updateState.status === "error" ? (
              <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
                {updateState.message}
              </div>
            ) : null}
            <div className="space-y-1.5">
              <label htmlFor="editDisplayName" className="block text-sm font-semibold text-slate-700">
                氏名
              </label>
              <Input
                id="editDisplayName"
                name="displayName"
                defaultValue={editing?.display_name ?? ""}
                required
                maxLength={100}
              />
              <FieldError message={updateState.fieldErrors?.displayName} />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="editRole" className="block text-sm font-semibold text-slate-700">
                権限
              </label>
              <NativeSelect id="editRole" name="role" defaultValue={editing?.role ?? "user"}>
                <option value="user">一般担当者</option>
                <option value="admin">管理者</option>
              </NativeSelect>
            </div>
            <DialogFooter>
              <Button type="button" variant="secondary" onClick={() => setEditing(null)}>
                キャンセル
              </Button>
              <SubmitButton label="保存する" />
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(toggleTarget)}
        onOpenChange={(open) => !open && setToggleTarget(null)}
        title={toggleTarget?.is_active ? "アカウントの利用停止" : "アカウントの再有効化"}
        description={
          toggleTarget?.is_active
            ? "このアカウントはログインできなくなります。登録済みの活動記録は削除されません。"
            : "このアカウントは再びログインできるようになります。"
        }
        confirmLabel={toggleTarget?.is_active ? "利用停止にする" : "再有効化する"}
        destructive={toggleTarget?.is_active}
        loading={pending}
        onConfirm={handleToggle}
      />
    </>
  );
}

/** アクションの結果をトーストで通知し、成功時にコールバックを呼ぶ */
function useResultEffect(state: ActionState, onSuccess: () => void) {
  const previous = React.useRef(state);
  React.useEffect(() => {
    if (previous.current === state) return;
    previous.current = state;
    if (state.status === "success") {
      toast.success(state.message ?? "完了しました");
      onSuccess();
    } else if (state.status === "error" && state.message) {
      toast.error(state.message);
    }
    // onSuccess は毎回同一である必要がないため依存に含めない
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);
}
