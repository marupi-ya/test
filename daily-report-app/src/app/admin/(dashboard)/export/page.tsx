import type { Metadata } from "next";
import Link from "next/link";
import { Download, FileJson, FileSpreadsheet, FileText, FileType } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input, NativeSelect } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/misc";
import { requireAdmin } from "@/lib/auth";
import { countActivityRecords, fetchProfiles } from "@/lib/data/activities";
import { filtersToSearchParams, parseActivityFilters } from "@/lib/activities/filters";
import { STATUS_OPTIONS } from "@/lib/constants";
import { EXPORT_FORMAT_LABELS } from "@/lib/export/builders";

export const metadata: Metadata = { title: "データ出力（管理者）" };
export const dynamic = "force-dynamic";

const FORMAT_ICONS = {
  xlsx: FileSpreadsheet,
  csv: FileType,
  json: FileJson,
  txt: FileText,
} as const;

export default async function AdminExportPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireAdmin();
  const params = await searchParams;
  const filters = parseActivityFilters(params);

  const [count, profiles] = await Promise.all([countActivityRecords(filters), fetchProfiles()]);
  const query = filtersToSearchParams(filters).toString();

  return (
    <>
      <PageHeader
        title="データ出力（管理者）"
        description="全担当者の活動記録を条件付きで出力できます。Excel には「全活動記録」「担当者別集計」「対応状況別集計」の3シートが含まれます。"
      />

      <Card className="mb-5">
        <CardHeader>
          <CardTitle>出力条件</CardTitle>
          <CardDescription>
            担当者は複数選択できます（Ctrl / Command キーを押しながらクリック）。条件を指定しない場合は全担当者が対象です。
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-0">
          <form method="get" action="/admin/export" className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5 sm:row-span-2">
                <label htmlFor="userId" className="block text-sm font-semibold text-slate-700">
                  担当者（複数選択可）
                </label>
                <select
                  id="userId"
                  name="userId"
                  multiple
                  size={8}
                  defaultValue={filters.userIds}
                  className="w-full rounded-xl border border-line bg-white px-3 py-2 text-[15px] shadow-sm"
                >
                  {profiles.map((profile) => (
                    <option key={profile.id} value={profile.id}>
                      {profile.display_name || profile.email}
                      {profile.is_active ? "" : "（利用停止）"}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <span className="block text-sm font-semibold text-slate-700">期間（登録日）</span>
                <div className="flex items-center gap-2">
                  <label htmlFor="createdFrom" className="sr-only">
                    登録日（開始）
                  </label>
                  <Input id="createdFrom" name="createdFrom" type="date" defaultValue={filters.createdFrom} />
                  <span className="text-slate-400">〜</span>
                  <label htmlFor="createdTo" className="sr-only">
                    登録日（終了）
                  </label>
                  <Input id="createdTo" name="createdTo" type="date" defaultValue={filters.createdTo} />
                </div>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="projectName" className="block text-sm font-semibold text-slate-700">
                  案件名（部分一致）
                </label>
                <Input id="projectName" name="projectName" defaultValue={filters.projectName} />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="draft" className="block text-sm font-semibold text-slate-700">
                  下書き / 登録済み
                </label>
                <NativeSelect id="draft" name="draft" defaultValue={filters.draft}>
                  <option value="all">すべて</option>
                  <option value="submitted">登録済みのみ</option>
                  <option value="draft">下書きのみ</option>
                </NativeSelect>
              </div>
            </div>

            <fieldset>
              <legend className="mb-2 text-sm font-semibold text-slate-700">対応状況</legend>
              <div className="flex flex-wrap gap-x-4 gap-y-2">
                {STATUS_OPTIONS.map((option) => (
                  <label key={option.value} className="flex cursor-pointer items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      name="status"
                      value={option.value}
                      defaultChecked={filters.statuses.includes(option.value)}
                      className="size-4 rounded border-slate-300 text-brand-600"
                    />
                    {option.label}
                  </label>
                ))}
              </div>
            </fieldset>

            <div className="flex flex-wrap gap-2">
              <Button type="submit">この条件で件数を確認</Button>
              <Button asChild variant="ghost">
                <Link href="/admin/export">条件をクリア</Link>
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>ダウンロード</CardTitle>
          <CardDescription>
            <span className="text-base font-bold text-slate-900">
              対象となる活動記録：{count.toLocaleString()}件
            </span>
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-0">
          <div className="grid gap-3 sm:grid-cols-2">
            {(Object.keys(EXPORT_FORMAT_LABELS) as (keyof typeof EXPORT_FORMAT_LABELS)[]).map((format) => {
              const Icon = FORMAT_ICONS[format];
              return (
                <a
                  key={format}
                  href={`/api/admin/export?${query}${query ? "&" : ""}format=${format}`}
                  className="flex items-center gap-3 rounded-xl border border-line bg-white px-4 py-4 transition-colors hover:border-brand-300 hover:bg-brand-50"
                  download
                >
                  <span className="flex size-10 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
                    <Icon className="size-5" aria-hidden="true" />
                  </span>
                  <span className="flex-1 text-[15px] font-semibold text-slate-900">
                    {EXPORT_FORMAT_LABELS[format]}
                  </span>
                  <Download className="size-4 text-slate-400" aria-hidden="true" />
                </a>
              );
            })}
          </div>
        </CardContent>
      </Card>
    </>
  );
}
