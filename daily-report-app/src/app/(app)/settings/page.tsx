import type { Metadata } from "next";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { DetailItem, PageHeader } from "@/components/ui/misc";
import { Badge } from "@/components/ui/badge";
import { ChangePasswordForm, ProfileForm } from "@/components/auth/account-forms";
import { changePasswordAction, updateProfileAction } from "@/lib/actions/auth";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { formatDateTime } from "@/lib/format";
import { auditActionLabel } from "@/lib/constants";
import type { AuditLog } from "@/types/database";

export const metadata: Metadata = { title: "アカウント設定" };
export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const { profile } = await requireUser();

  const supabase = await createClient();
  // RLS により自分の操作履歴のみ取得できる
  const { data: logs } = await supabase
    .from("audit_logs")
    .select("id,user_id,action,target_type,target_id,metadata,created_at")
    .order("created_at", { ascending: false })
    .limit(30);

  return (
    <>
      <PageHeader title="アカウント設定" description="プロフィールの確認とパスワードの変更ができます。" />

      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>プロフィール</CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            <dl className="mb-5">
              <DetailItem label="メールアドレス">{profile.email}</DetailItem>
              <DetailItem label="権限">
                <Badge
                  className={
                    profile.role === "admin"
                      ? "border-slate-300 bg-slate-800 text-white"
                      : "border-brand-200 bg-brand-50 text-brand-700"
                  }
                >
                  {profile.role === "admin" ? "管理者" : "一般担当者"}
                </Badge>
              </DetailItem>
              <DetailItem label="利用状態">
                {profile.is_active ? "利用中" : "利用停止中"}
              </DetailItem>
              <DetailItem label="最終ログイン">{formatDateTime(profile.last_login_at)}</DetailItem>
              <DetailItem label="登録日">{formatDateTime(profile.created_at)}</DetailItem>
            </dl>
            <ProfileForm action={updateProfileAction} defaultName={profile.display_name} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>パスワード変更</CardTitle>
            <CardDescription>
              パスワードは暗号化して保存されます。第三者に推測されにくいものを設定してください。
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-0">
            <ChangePasswordForm action={changePasswordAction} />
          </CardContent>
        </Card>
      </div>

      <Card className="mt-5">
        <CardHeader>
          <CardTitle>自分の操作履歴</CardTitle>
          <CardDescription>直近30件の操作履歴を表示しています。</CardDescription>
        </CardHeader>
        <CardContent className="pt-0">
          {(logs ?? []).length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-500">操作履歴はまだありません。</p>
          ) : (
            <ul className="divide-y divide-line">
              {((logs ?? []) as AuditLog[]).map((log) => (
                <li key={log.id} className="flex flex-wrap items-center gap-2 py-2.5 text-sm">
                  <time className="w-48 shrink-0 text-slate-500" dateTime={log.created_at}>
                    {formatDateTime(log.created_at)}
                  </time>
                  <span className="font-medium text-slate-800">{auditActionLabel(log.action)}</span>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </>
  );
}
