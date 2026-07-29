import type { Metadata } from "next";
import { PageHeader } from "@/components/ui/misc";
import { ActivityForm } from "@/components/activities/activity-form";
import { requireUser } from "@/lib/auth";
import { fetchNameOptions } from "@/lib/data/activities";

export const metadata: Metadata = { title: "活動記録の登録" };
export const dynamic = "force-dynamic";

export default async function NewActivityPage() {
  const { userId } = await requireUser();
  // 利用停止中の候補は新規登録のプルダウンに表示しない
  const options = await fetchNameOptions(userId, { activeOnly: true });

  return (
    <>
      <PageHeader
        title="活動記録の登録"
        description="担当案件の活動内容を入力してください。途中まででも下書き保存できます。"
      />
      <ActivityForm
        mode="create"
        contactOptions={options.contacts.map((option) => ({ value: option.id, label: option.name }))}
        projectOptions={options.projects.map((option) => ({ value: option.id, label: option.name }))}
      />
    </>
  );
}
