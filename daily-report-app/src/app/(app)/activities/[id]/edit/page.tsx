import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/ui/misc";
import { ActivityForm } from "@/components/activities/activity-form";
import { requireUser } from "@/lib/auth";
import { fetchActivityRecord, fetchNameOptions } from "@/lib/data/activities";
import { decomposeExpectedOrderDate } from "@/lib/validations/activity";
import type { ComboboxOption } from "@/components/ui/combobox";

export const metadata: Metadata = { title: "活動記録の編集" };
export const dynamic = "force-dynamic";

export default async function EditActivityPage({ params }: { params: Promise<{ id: string }> }) {
  const { userId } = await requireUser();
  const { id } = await params;

  const record = await fetchActivityRecord(id);
  if (!record || record.is_deleted || record.user_id !== userId) notFound();

  const options = await fetchNameOptions(userId);

  // 利用停止中の候補でも、既に選択されているものは選択肢に残す
  const toOptions = (
    list: { id: string; name: string; is_active: boolean }[],
    selectedId: string | null,
  ): ComboboxOption[] =>
    list
      .filter((option) => option.is_active || option.id === selectedId)
      .map((option) => ({
        value: option.id,
        label: option.is_active ? option.name : `${option.name}（利用停止）`,
      }));

  return (
    <>
      <PageHeader title="活動記録の編集" description="登録済みの内容を変更できます。" />
      <ActivityForm
        mode="edit"
        recordId={record.id}
        cancelHref={`/activities/${record.id}`}
        contactOptions={toOptions(options.contacts, record.contact_name_id)}
        projectOptions={toOptions(options.projects, record.project_name_id)}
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
