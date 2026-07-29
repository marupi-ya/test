import type { Metadata } from "next";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { DetailItem, PageHeader } from "@/components/ui/misc";
import { AppSettingsForm } from "@/components/admin/settings-form";
import { requireAdmin } from "@/lib/auth";
import { fetchAppSettings } from "@/lib/data/settings";
import { formatDateTime } from "@/lib/format";

export const metadata: Metadata = { title: "システム設定" };
export const dynamic = "force-dynamic";

export default async function AdminSettingsPage() {
  const { profile } = await requireAdmin();
  const settings = await fetchAppSettings();

  return (
    <>
      <PageHeader title="システム設定" description="アプリ全体の動作を設定します。" />

      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>権限とデータ保持</CardTitle>
            <CardDescription>設定内容はサーバー側とデータベース側の両方で検証されます。</CardDescription>
          </CardHeader>
          <CardContent className="pt-0">
            <AppSettingsForm
              adminCanEditRecords={settings.adminCanEditRecords}
              trashRetentionDays={settings.trashRetentionDays}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>ログイン中の管理者</CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            <dl>
              <DetailItem label="氏名">{profile.display_name || "—"}</DetailItem>
              <DetailItem label="メールアドレス">{profile.email}</DetailItem>
              <DetailItem label="最終ログイン">{formatDateTime(profile.last_login_at)}</DetailItem>
            </dl>
            <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
              管理者権限の付与は、Supabase の SQL エディタから
              <code className="mx-1 rounded bg-white px-1.5 py-0.5 text-xs">
                select public.promote_to_admin(&apos;メールアドレス&apos;);
              </code>
              を実行するか、担当者管理画面から権限を「管理者」に変更してください。
            </div>
          </CardContent>
        </Card>
      </div>
    </>
  );
}
