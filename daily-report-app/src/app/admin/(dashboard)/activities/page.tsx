import type { Metadata } from "next";
import Link from "next/link";
import { Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageHeader, EmptyState } from "@/components/ui/misc";
import { Pagination } from "@/components/ui/pagination";
import { ActivityTable } from "@/components/activities/activity-table";
import { ActivityFilterPanel } from "@/components/activities/filter-panel";
import { requireAdmin } from "@/lib/auth";
import { fetchActivityList, fetchProfiles } from "@/lib/data/activities";
import { fetchAppSettings, resolveUserIdsByEmail } from "@/lib/data/settings";
import {
  filtersToSearchParams,
  hasActiveFilters,
  parseActivityFilters,
} from "@/lib/activities/filters";

export const metadata: Metadata = { title: "全活動記録" };
export const dynamic = "force-dynamic";

export default async function AdminActivitiesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireAdmin();
  const params = await searchParams;
  const filters = parseActivityFilters(params);

  // メールアドレスでの絞り込みは担当者 ID に解決してから適用する
  if (filters.userEmail) {
    const matched = await resolveUserIdsByEmail(filters.userEmail);
    filters.userIds =
      filters.userIds.length > 0
        ? filters.userIds.filter((id) => matched.includes(id))
        : matched.length > 0
          ? matched
          : ["00000000-0000-0000-0000-000000000000"];
  }

  const [{ rows, count, page, totalPages }, profiles, settings] = await Promise.all([
    fetchActivityList(filters),
    fetchProfiles(),
    fetchAppSettings(),
  ]);

  const owners = Object.fromEntries(
    profiles.map((profile) => [
      profile.id,
      { display_name: profile.display_name || profile.email, email: profile.email },
    ]),
  );
  const query = filtersToSearchParams(filters).toString();

  return (
    <>
      <PageHeader
        title="全活動記録"
        description={
          settings.adminCanEditRecords
            ? "全担当者の活動記録を確認・編集できます。"
            : "全担当者の活動記録を確認できます（現在は閲覧のみ。編集はシステム設定から許可できます）。"
        }
        action={
          <Button asChild variant="secondary">
            <Link href={`/admin/export${query ? `?${query}` : ""}`}>
              <Download aria-hidden="true" />
              この条件で出力
            </Link>
          </Button>
        }
      />

      <ActivityFilterPanel
        action="/admin/activities"
        filters={filters}
        variant="admin"
        hasFilters={hasActiveFilters(filters)}
        userOptions={profiles.map((profile) => ({
          value: profile.id,
          label: `${profile.display_name || profile.email}${profile.is_active ? "" : "（利用停止）"}`,
        }))}
      />

      {filters.deleted === "deleted" ? (
        <p className="mb-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          削除済みの活動記録を表示しています。詳細画面から復元できます（システム設定で管理者の編集を許可している場合）。
        </p>
      ) : null}

      {rows.length === 0 ? (
        <EmptyState
          title="条件に一致する活動記録がありません。"
          description="検索条件を変更するか、条件をクリアして再度お試しください。"
          actionLabel="条件をクリア"
          actionHref="/admin/activities"
        />
      ) : (
        <>
          <ActivityTable
            records={rows}
            basePath="/admin/activities"
            owners={owners}
            canEdit={settings.adminCanEditRecords && filters.deleted !== "deleted"}
          />
          <Pagination
            page={page}
            totalPages={totalPages}
            totalCount={count}
            basePath="/admin/activities"
            params={filtersToSearchParams(filters)}
          />
        </>
      )}
    </>
  );
}
