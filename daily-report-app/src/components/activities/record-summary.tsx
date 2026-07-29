import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { StatusBadge, DraftBadge } from "@/components/ui/badge";
import { formatDate, formatExpectedOrderDate } from "@/lib/format";
import { truncate } from "@/lib/utils";
import type { ActivityRecord } from "@/types/database";

/** ホーム画面などで使う簡易表示 */
export function RecordSummaryList({
  records,
  emptyText,
  hrefPrefix = "/activities",
  highlight = "due",
}: {
  records: ActivityRecord[];
  emptyText: string;
  hrefPrefix?: string;
  highlight?: "due" | "updated" | "expected";
}) {
  if (records.length === 0) {
    return <p className="px-1 py-6 text-center text-sm text-slate-500">{emptyText}</p>;
  }

  return (
    <ul className="divide-y divide-line">
      {records.map((record) => (
        <li key={record.id}>
          <Link
            href={`${hrefPrefix}/${record.id}`}
            className="flex items-center gap-3 px-1 py-3 transition-colors hover:bg-slate-50"
          >
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="truncate text-sm font-semibold text-slate-900">
                  {record.project_name_text || "（案件名なし）"}
                </span>
                <StatusBadge status={record.status} />
                {record.is_draft ? <DraftBadge isDraft /> : null}
              </div>
              <p className="mt-0.5 truncate text-xs text-slate-500">
                {record.contact_name_text || "（氏名なし）"}
                {" ／ "}
                {highlight === "due"
                  ? `期限 ${formatDate(record.next_action_due_date)}`
                  : highlight === "expected"
                    ? `受注予定 ${formatExpectedOrderDate(record.expected_order_date, record.expected_order_date_precision)}`
                    : `更新 ${formatDate(record.updated_at)}`}
              </p>
              <p className="mt-0.5 truncate text-xs text-slate-400">
                {truncate(record.next_action || record.last_contact, 46)}
              </p>
            </div>
            <ChevronRight className="size-4 shrink-0 text-slate-400" aria-hidden="true" />
          </Link>
        </li>
      ))}
    </ul>
  );
}
