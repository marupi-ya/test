import type { Metadata } from "next";
import Link from "next/link";
import { Download, FilePlus2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageHeader, EmptyState } from "@/components/ui/misc";
import { Pagination } from "@/components/ui/pagination";
import { ActivityTable } from "@/components/activities/activity-table";
import { ActivityFilterPanel } from "@/components/activities/filter-panel";
import { requireUser } from "@/lib/auth";
import { fetchActivityList, fetchNameOptions } from "@/lib/data/activities";
import {
  filtersToSearchParams,
  hasActiveFilters,
  parseActivityFilters,
} from "@/lib/activities/filters";

export const metadata: Metadata = { title: "活動確認" };
export const dynamic = "force-dynamic";

export default async function ActivitiesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { userId } = await requireUser();
  const params = await searchParams;
  const filters = parseActivityFilters(params);
  // 担当者向け画面では削除済みデータを表示しない
  filters.deleted = "active";

  const [{ rows, count, page, totalPages }, options] = await Promise.all([
    fetchActivityList(filters, { ownerId: userId }),
    fetchNameOptions(userId),
  ]);

  const filtered = hasActiveFilters(filters);
  const exportQuery = filtersToSearchParams(filters, { page: "" }).toString();

  return (
    <>
      <PageHeader
        title="活動確認"
        description="登録した活動記録を検索・確認できます。"
        action={
          <>
            <Button asChild>
              <Link href="/activities/new">
                <FilePlus2 aria-hidden="true" />
                活動記録を追加する
              </Link>
            </Button>
            <Button asChild variant="secondary">
              <Link href={`/export${exportQuery ? `?${exportQuery}` : ""}`}>
                <Download aria-hidden="true" />
                この条件で出力
              </Link>
            </Button>
          </>
        }
      />

      <ActivityFilterPanel
        action="/activities"
        filters={filters}
        hasFilters={filtered}
        contactOptions={options.contacts.map((option) => ({
          value: option.id,
          label: option.is_active ? option.name : `${option.name}（利用停止）`,
        }))}
        projectOptions={options.projects.map((option) => ({
          value: option.id,
          label: option.is_active ? option.name : `${option.name}（利用停止）`,
        }))}
      />

      {rows.length === 0 ? (
        filtered ? (
          <EmptyState
            title="条件に一致する活動記録がありません。"
            description="検索条件を変更するか、条件をクリアして再度お試しください。"
            actionLabel="条件をクリア"
            actionHref="/activities"
          />
        ) : (
          <EmptyState
            title="活動記録はまだ登録されていません。"
            description="「活動記録を追加する」から最初の記録を登録してください。"
            actionLabel="活動記録を追加する"
            actionHref="/activities/new"
          />
        )
      ) : (
        <>
          <ActivityTable records={rows} basePath="/activities" />
          <Pagination
            page={page}
            totalPages={totalPages}
            totalCount={count}
            basePath="/activities"
            params={filtersToSearchParams(filters)}
          />
        </>
      )}
    </>
  );
}
