import type { Metadata } from "next";
import Link from "next/link";
import { AlarmClock, CalendarPlus, FileStack, RefreshCcw, UserCheck, UserX, Users } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StatCard } from "@/components/ui/stat-card";
import { PageHeader } from "@/components/ui/misc";
import { RecordSummaryList } from "@/components/activities/record-summary";
import { requireAdmin } from "@/lib/auth";
import { fetchAdminStats } from "@/lib/data/dashboard";
import { formatDateTime, todayInJst, toJstParts } from "@/lib/format";

export const metadata: Metadata = { title: "管理者ホーム" };
export const dynamic = "force-dynamic";

export default async function AdminHomePage() {
  await requireAdmin();
  const stats = await fetchAdminStats();

  const { year, month } = toJstParts(new Date());
  const monthStart = `${year}-${String(month).padStart(2, "0")}-01`;
  const monthEnd = todayInJst();

  return (
    <>
      <PageHeader title="管理者ホーム" description="全担当者の活動状況を確認できます。" />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="登録担当者数" value={stats.userCount} unit="名" href="/admin/users" icon={Users} />
        <StatCard
          label="利用中の担当者"
          value={stats.activeUserCount}
          unit="名"
          href="/admin/users"
          icon={UserCheck}
          tone="success"
        />
        <StatCard
          label="利用停止中の担当者"
          value={stats.inactiveUserCount}
          unit="名"
          href="/admin/users"
          icon={UserX}
          tone="warning"
        />
        <StatCard label="全活動記録件数" value={stats.totalRecords} href="/admin/activities" icon={FileStack} />
        <StatCard
          label="今月の登録件数"
          value={stats.createdThisMonth}
          href={`/admin/activities?createdFrom=${monthStart}&createdTo=${monthEnd}`}
          icon={CalendarPlus}
        />
        <StatCard
          label="本日の更新件数"
          value={stats.updatedToday}
          href={`/admin/activities?updatedFrom=${monthEnd}&updatedTo=${monthEnd}&sort=updated_desc`}
          icon={RefreshCcw}
        />
        <StatCard
          label="NEXTアクション期限超過"
          value={stats.overdueCount}
          href="/admin/activities?overdue=1&sort=due_asc"
          icon={AlarmClock}
          tone="danger"
        />
      </div>

      <Card className="mt-6">
        <CardHeader>
          <CardTitle>担当者別の活動記録件数</CardTitle>
        </CardHeader>
        <CardContent className="pt-0">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] border-collapse text-sm">
              <thead>
                <tr className="border-b border-line text-left text-xs font-bold text-slate-600">
                  <th className="px-3 py-2.5">担当者</th>
                  <th className="px-3 py-2.5">メールアドレス</th>
                  <th className="px-3 py-2.5 text-right">活動記録</th>
                  <th className="px-3 py-2.5 text-right">今月登録</th>
                  <th className="px-3 py-2.5 text-right">期限超過</th>
                  <th className="px-3 py-2.5">最終更新</th>
                  <th className="px-3 py-2.5"></th>
                </tr>
              </thead>
              <tbody>
                {stats.perUser.map((row) => (
                  <tr key={row.user_id} className="border-b border-line last:border-b-0">
                    <td className="px-3 py-2.5 font-medium text-slate-800">
                      {row.display_name || "—"}
                      {!row.is_active ? (
                        <span className="ml-2 rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-600">
                          利用停止
                        </span>
                      ) : null}
                    </td>
                    <td className="px-3 py-2.5 text-slate-600">{row.email}</td>
                    <td className="px-3 py-2.5 text-right tabular-nums">{row.record_count}</td>
                    <td className="px-3 py-2.5 text-right tabular-nums">{row.month_count}</td>
                    <td className="px-3 py-2.5 text-right tabular-nums text-rose-600">
                      {row.overdue_count}
                    </td>
                    <td className="px-3 py-2.5 text-slate-600">
                      {row.last_record_updated_at ? formatDateTime(row.last_record_updated_at) : "—"}
                    </td>
                    <td className="px-3 py-2.5 text-right">
                      <Link
                        href={`/admin/activities?userId=${row.user_id}`}
                        className="text-xs font-semibold text-brand-700 hover:underline"
                      >
                        記録を見る
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      <div className="mt-5 grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>最近更新された活動記録</CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            <RecordSummaryList
              records={stats.recentlyUpdated}
              emptyText="活動記録はまだありません。"
              hrefPrefix="/admin/activities"
              highlight="updated"
            />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>受注予定時期が近い案件</CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            <RecordSummaryList
              records={stats.upcomingOrders}
              emptyText="受注予定時期が登録された案件はありません。"
              hrefPrefix="/admin/activities"
              highlight="expected"
            />
          </CardContent>
        </Card>
      </div>
    </>
  );
}
