import type { Metadata } from "next";
import { PageHeader } from "@/components/ui/misc";
import { OptionManager } from "@/components/master-data/option-manager";
import { requireUser } from "@/lib/auth";
import { fetchNameOptions } from "@/lib/data/activities";

export const metadata: Metadata = { title: "プルダウン管理" };
export const dynamic = "force-dynamic";

export default async function MasterDataPage() {
  const { userId } = await requireUser();
  const options = await fetchNameOptions(userId);

  return (
    <>
      <PageHeader
        title="プルダウン管理"
        description="活動記録の入力画面で使う氏名・案件名の候補を管理します。過去のデータに影響するため、完全削除ではなく利用停止で運用してください。"
      />
      <div className="grid gap-5 lg:grid-cols-2">
        <OptionManager kind="contact" options={options.contacts} />
        <OptionManager kind="project" options={options.projects} />
      </div>
    </>
  );
}
