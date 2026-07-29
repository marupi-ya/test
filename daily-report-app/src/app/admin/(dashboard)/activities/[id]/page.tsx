import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/misc";
import { RecordDetail, RecordHistory } from "@/components/activities/record-detail";
import { RestoreRecordButton } from "@/components/admin/restore-record-button";
import { requireAdmin } from "@/lib/auth";
import { fetchActivityHistories, fetchActivityRecord } from "@/lib/data/activities";
import { fetchAppSettings } from "@/lib/data/settings";
import { createClient } from "@/lib/supabase/server";
import { formatDateTime } from "@/lib/format";

export const metadata: Metadata = { title: "活動記録の詳細（管理者）" };
export const dynamic = "force-dynamic";

export default async function AdminActivityDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdmin();
  const { id } = await params;

  const record = await fetchActivityRecord(id);
  if (!record) notFound();

  const supabase = await createClient();
  const [{ data: owner }, histories, settings] = await Promise.all([
    supabase
      .from("profiles")
      .select("display_name,email")
      .eq("id", record.user_id)
      .maybeSingle<{ display_name: string; email: string }>(),
    fetchActivityHistories(record.id),
    fetchAppSettings(),
  ]);

  return (
    <>
      <PageHeader
        title="活動記録の詳細"
        description={
          record.is_deleted
            ? `この記録は削除済みです（削除日時: ${formatDateTime(record.deleted_at)}）。${
                settings.adminCanEditRecords
                  ? ""
                  : "復元するにはシステム設定で管理者の編集を許可してください。"
              }`
            : undefined
        }
        action={
          <>
            {settings.adminCanEditRecords && record.is_deleted ? (
              <RestoreRecordButton recordId={record.id} />
            ) : null}
            {settings.adminCanEditRecords && !record.is_deleted ? (
              <Button asChild>
                <Link href={`/admin/activities/${record.id}/edit`}>
                  <Pencil aria-hidden="true" />
                  編集
                </Link>
              </Button>
            ) : null}
            <Button asChild variant="secondary">
              <Link href="/admin/activities">
                <ArrowLeft aria-hidden="true" />
                一覧に戻る
              </Link>
            </Button>
          </>
        }
      />

      <RecordDetail record={record} owner={owner} />

      <Card className="mt-6">
        <CardHeader>
          <CardTitle>変更履歴</CardTitle>
        </CardHeader>
        <CardContent className="pt-0">
          <RecordHistory histories={histories} />
        </CardContent>
      </Card>
    </>
  );
}
