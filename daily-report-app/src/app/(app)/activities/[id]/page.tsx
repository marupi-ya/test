import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/misc";
import { RecordDetail, RecordHistory } from "@/components/activities/record-detail";
import { DeleteRecordButton } from "@/components/activities/delete-record-button";
import { requireUser } from "@/lib/auth";
import { fetchActivityHistories, fetchActivityRecord } from "@/lib/data/activities";

export const metadata: Metadata = { title: "活動記録の詳細" };
export const dynamic = "force-dynamic";

export default async function ActivityDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { userId } = await requireUser();
  const { id } = await params;

  const record = await fetchActivityRecord(id);
  // RLS で他人の記録は取得できないため、ここに到達した時点で自分の記録のみ。
  // 念のためサーバー側でも所有者を確認する。
  if (!record || record.is_deleted || record.user_id !== userId) notFound();

  const histories = await fetchActivityHistories(record.id);

  return (
    <>
      <PageHeader
        title="活動記録の詳細"
        action={
          <>
            <Button asChild>
              <Link href={`/activities/${record.id}/edit`}>
                <Pencil aria-hidden="true" />
                編集
              </Link>
            </Button>
            <DeleteRecordButton recordId={record.id} />
            <Button asChild variant="secondary">
              <Link href="/activities">
                <ArrowLeft aria-hidden="true" />
                一覧に戻る
              </Link>
            </Button>
          </>
        }
      />

      <RecordDetail record={record} />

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
