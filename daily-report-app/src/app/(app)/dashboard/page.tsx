import type { Metadata } from "next";
import Link from "next/link";
import { AlarmClock, CalendarClock, FilePlus2, FileStack, FileText, RefreshCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StatCard } from "@/components/ui/stat-card";
import { PageHeader } from "@/components/ui/misc";
import { RecordSummaryList } from "@/components/activities/record-summary";
import { requireUser } from "@/lib/auth";
import { fetchDashboardStats } from "@/lib/data/dashboard";
import { todayInJst, toJstParts } from "@/lib/format";

export const metadata: Metadata = { title: "ホーム" };
export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const { userId, profile } = await requireUser();
  const stats = await fetchDashboardStats(userId);

  const now = new Date();
  const { year, month } = toJstParts(now);
  const monthStart = `${year}-${String(month).padStart(2, "0")}-01`;
  const monthEnd = todayInJst();

  return (
    <>
      <PageHeader
        title={`こんにちは、${profile.display_name || profile.email} さん`}
        description="担当案件の活動状況をひと目で確認できます。"
        action={
          <Button asChild size="lg">
            <Link href="/activities/new">
              <FilePlus2 aria-hidden="true" />
              活動記録を追加する
            </Link>
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <StatCard
          label="活動記録の総件数"
          value={stats.total}
          href="/activities"
          icon={FileStack}
          description="下書きを含む、削除していない記録の件数です。"
        />
        <StatCard
          label="今月登録した件数"
          value={stats.createdThisMonth}
          href={`/activities?createdFrom=${monthStart}&createdTo=${monthEnd}`}
          icon={FilePlus2}
          tone="success"
        />
        <StatCard
          label="今月更新した件数"
          value={stats.updatedThisMonth}
          href={`/activities?updatedFrom=${monthStart}&updatedTo=${monthEnd}&sort=updated_desc`}
          icon={RefreshCcw}
        />
        <StatCard
          label="NEXTアクション期限が近い"
          value={stats.dueSoonCount}
          href="/activities?dueSoon=1&sort=due_asc"
          icon={AlarmClock}
          tone="warning"
          description="7日以内に期限を迎える記録です。"
        />
        <StatCard
          label="NEXTアクション期限を超過"
          value={stats.overdueCount}
          href="/activities?overdue=1&sort=due_asc"
          icon={CalendarClock}
          tone="danger"
        />
        <StatCard
          label="下書きの件数"
          value={stats.draftCount}
          href="/activities?draft=draft"
          icon={FileText}
          tone="warning"
        />
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>期限が近い活動記録</CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            <RecordSummaryList
              records={stats.dueSoon}
              emptyText="7日以内に期限を迎える記録はありません。"
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>期限を過ぎている活動記録</CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            <RecordSummaryList records={stats.overdue} emptyText="期限を過ぎている記録はありません。" />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>直近の受注予定案件</CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            <RecordSummaryList
              records={stats.upcomingOrders}
              emptyText="受注予定時期が登録された案件はありません。"
              highlight="expected"
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>最近更新した活動記録</CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            <RecordSummaryList
              records={stats.recentlyUpdated}
              emptyText="活動記録はまだ登録されていません。"
              highlight="updated"
            />
          </CardContent>
        </Card>
      </div>
    </>
  );
}
