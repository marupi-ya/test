import Link from "next/link";
import { Eye, Pencil } from "lucide-react";
import { StatusBadge, DraftBadge } from "@/components/ui/badge";
import { formatDate, formatDateTime, formatExpectedOrderDate } from "@/lib/format";
import { truncate } from "@/lib/utils";
import type { ActivityRecord } from "@/types/database";

type OwnerMap = Record<string, { display_name: string; email: string }>;

/**
 * 活動記録の一覧。
 * パソコンではテーブル、スマートフォンではカード形式で表示する。
 */
export function ActivityTable({
  records,
  basePath,
  owners,
  canEdit = true,
}: {
  records: ActivityRecord[];
  basePath: string;
  owners?: OwnerMap;
  canEdit?: boolean;
}) {
  return (
    <>
      {/* パソコン: テーブル表示 */}
      <div className="hidden overflow-x-auto rounded-2xl border border-line bg-white shadow-[0_1px_3px_rgba(15,23,42,0.06)] lg:block">
        <table className="w-full min-w-[1100px] border-collapse text-sm">
          <thead>
            <tr className="border-b border-line bg-surface text-left text-xs font-bold text-slate-600">
              {owners ? <th className="px-4 py-3">担当者</th> : null}
              <th className="px-4 py-3">氏名</th>
              <th className="px-4 py-3">案件名</th>
              <th className="px-4 py-3">最終コンタクト</th>
              <th className="px-4 py-3">NEXTアクション</th>
              <th className="px-4 py-3 whitespace-nowrap">NEXT期限</th>
              <th className="px-4 py-3 whitespace-nowrap">受注予定時期</th>
              <th className="px-4 py-3">対応状況</th>
              <th className="px-4 py-3 whitespace-nowrap">登録日</th>
              <th className="px-4 py-3 whitespace-nowrap">最終更新日</th>
              <th className="px-4 py-3 text-right">操作</th>
            </tr>
          </thead>
          <tbody>
            {records.map((record) => (
              <tr key={record.id} className="border-b border-line last:border-b-0 hover:bg-surface">
                {owners ? (
                  <td className="px-4 py-3 align-top">
                    <p className="font-medium text-slate-800">
                      {owners[record.user_id]?.display_name ?? "—"}
                    </p>
                    <p className="text-xs text-slate-500">{owners[record.user_id]?.email ?? ""}</p>
                  </td>
                ) : null}
                <td className="px-4 py-3 align-top font-medium text-slate-800">
                  {record.contact_name_text || "—"}
                </td>
                <td className="px-4 py-3 align-top">
                  <span className="font-medium text-slate-900">{record.project_name_text || "—"}</span>
                  {record.is_draft ? (
                    <span className="ml-2 align-middle">
                      <DraftBadge isDraft />
                    </span>
                  ) : null}
                </td>
                <td className="max-w-[220px] px-4 py-3 align-top text-slate-600">
                  {truncate(record.last_contact, 40) || "—"}
                </td>
                <td className="max-w-[220px] px-4 py-3 align-top text-slate-600">
                  {truncate(record.next_action, 40) || "—"}
                </td>
                <td className="px-4 py-3 align-top whitespace-nowrap text-slate-600">
                  {formatDate(record.next_action_due_date)}
                </td>
                <td className="px-4 py-3 align-top whitespace-nowrap text-slate-600">
                  {formatExpectedOrderDate(record.expected_order_date, record.expected_order_date_precision)}
                </td>
                <td className="px-4 py-3 align-top">
                  <StatusBadge status={record.status} />
                </td>
                <td className="px-4 py-3 align-top whitespace-nowrap text-slate-600">
                  {formatDate(record.created_at)}
                </td>
                <td className="px-4 py-3 align-top whitespace-nowrap text-slate-600">
                  {formatDateTime(record.updated_at)}
                </td>
                <td className="px-4 py-3 align-top">
                  <div className="flex justify-end gap-1.5">
                    <Link
                      href={`${basePath}/${record.id}`}
                      className="inline-flex h-9 items-center gap-1 rounded-lg border border-line px-2.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50"
                    >
                      <Eye className="size-3.5" aria-hidden="true" />
                      詳細
                    </Link>
                    {canEdit ? (
                      <Link
                        href={`${basePath}/${record.id}/edit`}
                        className="inline-flex h-9 items-center gap-1 rounded-lg border border-brand-200 bg-brand-50 px-2.5 text-xs font-semibold text-brand-700 transition-colors hover:bg-brand-100"
                      >
                        <Pencil className="size-3.5" aria-hidden="true" />
                        編集
                      </Link>
                    ) : null}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* スマートフォン: カード表示 */}
      <ul className="space-y-3 lg:hidden">
        {records.map((record) => (
          <li
            key={record.id}
            className="rounded-2xl border border-line bg-white p-4 shadow-[0_1px_3px_rgba(15,23,42,0.06)]"
          >
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={record.status} />
              {record.is_draft ? <DraftBadge isDraft /> : null}
            </div>
            <p className="mt-2 text-base font-bold text-slate-900">{record.project_name_text || "—"}</p>
            <p className="text-sm text-slate-600">{record.contact_name_text || "—"}</p>
            {owners ? (
              <p className="mt-1 text-xs text-slate-500">
                担当者: {owners[record.user_id]?.display_name ?? "—"}
              </p>
            ) : null}

            <dl className="mt-3 space-y-1.5 text-sm">
              <div className="flex gap-2">
                <dt className="w-28 shrink-0 text-slate-500">最終コンタクト</dt>
                <dd className="text-slate-700">{truncate(record.last_contact, 60) || "—"}</dd>
              </div>
              <div className="flex gap-2">
                <dt className="w-28 shrink-0 text-slate-500">NEXTアクション</dt>
                <dd className="text-slate-700">{truncate(record.next_action, 60) || "—"}</dd>
              </div>
              <div className="flex gap-2">
                <dt className="w-28 shrink-0 text-slate-500">NEXT期限</dt>
                <dd className="text-slate-700">{formatDate(record.next_action_due_date)}</dd>
              </div>
              <div className="flex gap-2">
                <dt className="w-28 shrink-0 text-slate-500">受注予定時期</dt>
                <dd className="text-slate-700">
                  {formatExpectedOrderDate(record.expected_order_date, record.expected_order_date_precision)}
                </dd>
              </div>
              <div className="flex gap-2">
                <dt className="w-28 shrink-0 text-slate-500">登録日</dt>
                <dd className="text-slate-700">{formatDate(record.created_at)}</dd>
              </div>
              <div className="flex gap-2">
                <dt className="w-28 shrink-0 text-slate-500">最終更新日</dt>
                <dd className="text-slate-700">{formatDateTime(record.updated_at)}</dd>
              </div>
            </dl>

            <div className="mt-4 flex gap-2">
              <Link
                href={`${basePath}/${record.id}`}
                className="inline-flex h-11 flex-1 items-center justify-center gap-1.5 rounded-xl border border-line text-sm font-semibold text-slate-700"
              >
                <Eye className="size-4" aria-hidden="true" />
                詳細
              </Link>
              {canEdit ? (
                <Link
                  href={`${basePath}/${record.id}/edit`}
                  className="inline-flex h-11 flex-1 items-center justify-center gap-1.5 rounded-xl border border-brand-200 bg-brand-50 text-sm font-semibold text-brand-700"
                >
                  <Pencil className="size-4" aria-hidden="true" />
                  編集
                </Link>
              ) : null}
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
