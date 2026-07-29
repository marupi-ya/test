import type { Metadata } from "next";
import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import { Input, NativeSelect } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { PageHeader, EmptyState } from "@/components/ui/misc";
import { Pagination } from "@/components/ui/pagination";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { fetchProfiles } from "@/lib/data/activities";
import { AUDIT_ACTIONS, auditActionLabel } from "@/lib/constants";
import { formatDateTime, jstDateToUtcEnd, jstDateToUtcStart } from "@/lib/format";

export const metadata: Metadata = { title: "操作履歴" };
export const dynamic = "force-dynamic";

const PAGE_SIZE = 50;

export default async function AuditLogsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireAdmin();
  const params = await searchParams;

  const value = (key: string) => {
    const raw = params[key];
    return (Array.isArray(raw) ? raw[0] : raw) ?? "";
  };

  const action = value("action");
  const userId = value("userId");
  const from = value("from");
  const to = value("to");
  const page = Math.max(1, Number(value("page") || "1") || 1);

  const supabase = await createClient();
  let query = supabase
    .from("audit_logs")
    .select("id,user_id,action,target_type,target_id,metadata,created_at", { count: "exact" });

  if (action) query = query.eq("action", action);
  if (userId) query = query.eq("user_id", userId);
  if (from) query = query.gte("created_at", jstDateToUtcStart(from));
  if (to) query = query.lt("created_at", jstDateToUtcEnd(to));

  const [{ data, count }, profiles] = await Promise.all([
    query.order("created_at", { ascending: false }).range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1),
    fetchProfiles(),
  ]);

  const owners = Object.fromEntries(
    profiles.map((profile) => [profile.id, profile.display_name || profile.email]),
  );
  const total = count ?? 0;
  const urlParams = new URLSearchParams();
  if (action) urlParams.set("action", action);
  if (userId) urlParams.set("userId", userId);
  if (from) urlParams.set("from", from);
  if (to) urlParams.set("to", to);

  return (
    <>
      <PageHeader title="操作履歴" description="ログイン、活動記録の登録・編集・削除、データ出力などの履歴です。" />

      <Card className="mb-5">
        <CardContent>
          <form method="get" action="/admin/audit-logs" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            <div className="space-y-1.5">
              <label htmlFor="action" className="block text-sm font-semibold text-slate-700">
                操作
              </label>
              <NativeSelect id="action" name="action" defaultValue={action}>
                <option value="">すべて</option>
                {Object.entries(AUDIT_ACTIONS).map(([key, label]) => (
                  <option key={key} value={key}>
                    {label}
                  </option>
                ))}
              </NativeSelect>
            </div>
            <div className="space-y-1.5">
              <label htmlFor="userId" className="block text-sm font-semibold text-slate-700">
                担当者
              </label>
              <NativeSelect id="userId" name="userId" defaultValue={userId}>
                <option value="">すべて</option>
                {profiles.map((profile) => (
                  <option key={profile.id} value={profile.id}>
                    {profile.display_name || profile.email}
                  </option>
                ))}
              </NativeSelect>
            </div>
            <div className="space-y-1.5">
              <label htmlFor="from" className="block text-sm font-semibold text-slate-700">
                開始日
              </label>
              <Input id="from" name="from" type="date" defaultValue={from} />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="to" className="block text-sm font-semibold text-slate-700">
                終了日
              </label>
              <Input id="to" name="to" type="date" defaultValue={to} />
            </div>
            <div className="flex items-end gap-2">
              <Button type="submit">検索</Button>
              <Button asChild variant="ghost">
                <Link href="/admin/audit-logs">クリア</Link>
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {(data ?? []).length === 0 ? (
        <EmptyState title="該当する操作履歴がありません。" description="条件を変更して再度お試しください。" />
      ) : (
        <>
          <div className="overflow-x-auto rounded-2xl border border-line bg-white shadow-[0_1px_3px_rgba(15,23,42,0.06)]">
            <table className="w-full min-w-[820px] border-collapse text-sm">
              <thead>
                <tr className="border-b border-line bg-surface text-left text-xs font-bold text-slate-600">
                  <th className="px-4 py-3">日時</th>
                  <th className="px-4 py-3">担当者</th>
                  <th className="px-4 py-3">操作</th>
                  <th className="px-4 py-3">対象</th>
                  <th className="px-4 py-3">詳細</th>
                </tr>
              </thead>
              <tbody>
                {(data ?? []).map((log) => (
                  <tr key={log.id as string} className="border-b border-line last:border-b-0">
                    <td className="whitespace-nowrap px-4 py-3 text-slate-600">
                      {formatDateTime(log.created_at as string)}
                    </td>
                    <td className="px-4 py-3 text-slate-800">
                      {owners[log.user_id as string] ?? "—"}
                    </td>
                    <td className="px-4 py-3 font-medium text-slate-800">
                      {auditActionLabel(log.action as string)}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-500">
                      {log.target_type ? (
                        log.target_type === "activity_record" && log.target_id ? (
                          <Link
                            href={`/admin/activities/${log.target_id}`}
                            className="text-brand-700 hover:underline"
                          >
                            活動記録
                          </Link>
                        ) : (
                          String(log.target_type)
                        )
                      ) : (
                        "—"
                      )}
                    </td>
                    <td className="max-w-[280px] truncate px-4 py-3 text-xs text-slate-500">
                      {log.metadata ? JSON.stringify(log.metadata) : ""}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination
            page={page}
            totalPages={Math.max(1, Math.ceil(total / PAGE_SIZE))}
            totalCount={total}
            basePath="/admin/audit-logs"
            params={urlParams}
          />
        </>
      )}
    </>
  );
}
