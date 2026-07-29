import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { PageHeader } from "@/components/ui/misc";
import { ActivityForm } from "@/components/activities/activity-form";
import { requireAdmin } from "@/lib/auth";
import { fetchActivityRecord, fetchNameOptions } from "@/lib/data/activities";
import { fetchAppSettings } from "@/lib/data/settings";
import { decomposeExpectedOrderDate } from "@/lib/validations/activity";

export const metadata: Metadata = { title: "活動記録の編集（管理者）" };
export const dynamic = "force-dynamic";

export default async function AdminEditActivityPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdmin();
  const settings = await fetchAppSettings();
  // 初期設定では管理者は閲覧のみ。設定で許可された場合だけ編集画面を開ける。
  if (!settings.adminCanEditRecords) redirect("/admin/activities?error=readonly");

  const { id } = await params;
  const record = await fetchActivityRecord(id);
  if (!record || record.is_deleted) notFound();

  // 候補は記録の所有者（担当者）のものを使う
  const options = await fetchNameOptions(record.user_id);

  return (
    <>
      <PageHeader
        title="活動記録の編集（管理者）"
        description="管理者として他の担当者の記録を編集しています。変更内容は履歴に記録されます。"
      />
      <ActivityForm
        mode="edit"
        recordId={record.id}
        cancelHref={`/admin/activities/${record.id}`}
        detailBasePath="/admin/activities"
        contactOptions={options.contacts.map((option) => ({
          value: option.id,
          label: option.is_active ? option.name : `${option.name}（利用停止）`,
        }))}
        projectOptions={options.projects.map((option) => ({
          value: option.id,
          label: option.is_active ? option.name : `${option.name}（利用停止）`,
        }))}
        defaultValues={{
          contactNameId: record.contact_name_id ?? "",
          projectNameId: record.project_name_id ?? "",
          lastContact: record.last_contact ?? "",
          nextAction: record.next_action ?? "",
          nextActionDueDate: record.next_action_due_date ?? "",
          status: record.status,
          memo: record.memo ?? "",
          isDraft: record.is_draft,
          ...decomposeExpectedOrderDate(record.expected_order_date, record.expected_order_date_precision),
        }}
      />
    </>
  );
}
