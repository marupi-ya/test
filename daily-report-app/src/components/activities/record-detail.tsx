import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StatusBadge, DraftBadge } from "@/components/ui/badge";
import { DetailItem } from "@/components/ui/misc";
import { formatDate, formatDateTime, formatExpectedOrderDate } from "@/lib/format";
import { HISTORY_ACTION_LABELS } from "@/lib/constants";
import type { ActivityRecord } from "@/types/database";

/** 活動記録の詳細（全文表示） */
export function RecordDetail({
  record,
  owner,
}: {
  record: ActivityRecord;
  owner?: { display_name: string; email: string } | null;
}) {
  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge status={record.status} />
          <DraftBadge isDraft={record.is_draft} />
        </div>
        <CardTitle className="pt-1 text-lg">{record.project_name_text || "（案件名なし）"}</CardTitle>
      </CardHeader>
      <CardContent className="pt-0">
        <dl>
          {owner ? (
            <DetailItem label="担当者">
              {owner.display_name}
              <span className="ml-2 text-sm text-slate-500">{owner.email}</span>
            </DetailItem>
          ) : null}
          <DetailItem label="氏名">{record.contact_name_text || "—"}</DetailItem>
          <DetailItem label="案件名">{record.project_name_text || "—"}</DetailItem>
          <DetailItem label="最終コンタクト">{record.last_contact || "—"}</DetailItem>
          <DetailItem label="NEXTアクション">{record.next_action || "—"}</DetailItem>
          <DetailItem label="NEXTアクション期限">{formatDate(record.next_action_due_date)}</DetailItem>
          <DetailItem label="受注予定時期">
            {formatExpectedOrderDate(record.expected_order_date, record.expected_order_date_precision)}
          </DetailItem>
          <DetailItem label="対応状況">
            <StatusBadge status={record.status} />
          </DetailItem>
          <DetailItem label="補足メモ">{record.memo || "—"}</DetailItem>
          <DetailItem label="下書き / 登録済み">{record.is_draft ? "下書き" : "登録済み"}</DetailItem>
          <DetailItem label="登録日時">{formatDateTime(record.created_at)}</DetailItem>
          <DetailItem label="最終更新日時">{formatDateTime(record.updated_at)}</DetailItem>
        </dl>
      </CardContent>
    </Card>
  );
}

type HistoryRow = {
  id: string;
  action_type: string;
  created_at: string;
  before_data: Record<string, unknown> | null;
  after_data: Record<string, unknown> | null;
};

const TRACKED_FIELDS: Record<string, string> = {
  contact_name_text: "氏名",
  project_name_text: "案件名",
  last_contact: "最終コンタクト",
  next_action: "NEXTアクション",
  next_action_due_date: "NEXTアクション期限",
  expected_order_date: "受注予定時期",
  expected_order_date_precision: "受注予定時期の精度",
  status: "対応状況",
  memo: "補足メモ",
  is_draft: "下書き",
  is_deleted: "削除",
};

function diffFields(before: Record<string, unknown> | null, after: Record<string, unknown> | null) {
  if (!before || !after) return [];
  return Object.keys(TRACKED_FIELDS)
    .filter((key) => JSON.stringify(before[key] ?? null) !== JSON.stringify(after[key] ?? null))
    .map((key) => ({
      label: TRACKED_FIELDS[key],
      before: String(before[key] ?? "（未入力）"),
      after: String(after[key] ?? "（未入力）"),
    }));
}

/** 変更履歴（変更前・変更後を表示） */
export function RecordHistory({ histories }: { histories: HistoryRow[] }) {
  if (histories.length === 0) {
    return <p className="px-1 py-6 text-center text-sm text-slate-500">履歴はまだありません。</p>;
  }

  return (
    <ol className="space-y-4">
      {histories.map((history) => {
        const changes = diffFields(history.before_data, history.after_data);
        return (
          <li key={history.id} className="border-b border-line pb-4 last:border-b-0 last:pb-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-bold text-slate-700">
                {HISTORY_ACTION_LABELS[history.action_type] ?? history.action_type}
              </span>
              <time className="text-xs text-slate-500" dateTime={history.created_at}>
                {formatDateTime(history.created_at)}
              </time>
            </div>
            {changes.length > 0 ? (
              <ul className="mt-2 space-y-1 text-sm">
                {changes.map((change) => (
                  <li key={change.label} className="text-slate-600">
                    <span className="font-semibold text-slate-700">{change.label}</span>：
                    <span className="text-slate-500 line-through">{change.before}</span>
                    <span className="mx-1">→</span>
                    <span className="text-slate-900">{change.after}</span>
                  </li>
                ))}
              </ul>
            ) : null}
          </li>
        );
      })}
    </ol>
  );
}
