import ExcelJS from "exceljs";
import { formatDate, formatDateTime, formatExpectedOrderDate, safeFileNamePart, fileTimestamp } from "@/lib/format";
import { PRECISION_LABELS, statusLabel, type DatePrecision } from "@/lib/constants";
import type { ActivityRecord } from "@/types/database";

export const EXPORT_FORMATS = ["xlsx", "csv", "json", "txt"] as const;
export type ExportFormat = (typeof EXPORT_FORMATS)[number];

export const EXPORT_FORMAT_LABELS: Record<ExportFormat, string> = {
  xlsx: "Excel形式（.xlsx）",
  csv: "CSV形式（.csv）",
  json: "JSON形式（.json）",
  txt: "テキスト形式（.txt）",
};

/** 出力する列（この順序で出力する） */
export const EXPORT_COLUMNS = [
  "担当者名",
  "担当者メールアドレス",
  "氏名",
  "案件名",
  "最終コンタクト",
  "NEXTアクション",
  "NEXTアクション期限",
  "受注予定時期",
  "受注予定時期の精度",
  "対応状況",
  "補足メモ",
  "下書き/登録済み",
  "登録日時",
  "更新日時",
] as const;

export type ExportColumn = (typeof EXPORT_COLUMNS)[number];
export type ExportRow = Record<ExportColumn, string>;

export type OwnerInfo = { display_name: string; email: string };

/** 活動記録を出力用の行データへ変換する */
export function toExportRows(
  records: ActivityRecord[],
  owners: Record<string, OwnerInfo>,
): ExportRow[] {
  return records.map((record) => {
    const owner = owners[record.user_id];
    return {
      担当者名: owner?.display_name ?? "",
      担当者メールアドレス: owner?.email ?? "",
      氏名: record.contact_name_text ?? "",
      案件名: record.project_name_text ?? "",
      最終コンタクト: record.last_contact ?? "",
      NEXTアクション: record.next_action ?? "",
      NEXTアクション期限: record.next_action_due_date ? formatDate(record.next_action_due_date) : "",
      受注予定時期: formatExpectedOrderDate(
        record.expected_order_date,
        record.expected_order_date_precision,
      ),
      受注予定時期の精度:
        PRECISION_LABELS[(record.expected_order_date_precision ?? "unknown") as DatePrecision] ?? "",
      対応状況: statusLabel(record.status),
      補足メモ: record.memo ?? "",
      "下書き/登録済み": record.is_draft ? "下書き" : "登録済み",
      登録日時: formatDateTime(record.created_at),
      更新日時: formatDateTime(record.updated_at),
    };
  });
}

/** CSV の 1 セルをエスケープする */
function escapeCsv(value: string): string {
  const normalized = value ?? "";
  if (/[",\r\n]/.test(normalized)) {
    return `"${normalized.replace(/"/g, '""')}"`;
  }
  return normalized;
}

/** UTF-8 BOM（Excel で開いても日本語が文字化けしないようにする） */
export const BOM = "﻿";

export function buildCsv(rows: ExportRow[]): string {
  const header = EXPORT_COLUMNS.map(escapeCsv).join(",");
  const body = rows.map((row) => EXPORT_COLUMNS.map((column) => escapeCsv(row[column])).join(","));
  return BOM + [header, ...body].join("\r\n") + "\r\n";
}

export function buildJson(rows: ExportRow[]): string {
  return JSON.stringify(
    {
      exported_at: new Date().toISOString(),
      time_zone: "Asia/Tokyo",
      count: rows.length,
      records: rows,
    },
    null,
    2,
  );
}

export function buildTxt(rows: ExportRow[], title = "活動記録一覧"): string {
  const lines: string[] = [
    `${title}`,
    `出力件数: ${rows.length}件`,
    `出力日時: ${formatDateTime(new Date())}`,
    "=".repeat(60),
    "",
  ];

  rows.forEach((row, index) => {
    lines.push(`【${index + 1}件目】`);
    for (const column of EXPORT_COLUMNS) {
      const value = (row[column] ?? "").replace(/\r?\n/g, "\n    ");
      lines.push(`  ${column}: ${value}`);
    }
    lines.push("-".repeat(60));
    lines.push("");
  });

  return BOM + lines.join("\r\n");
}

export type SummaryRow = {
  担当者名: string;
  メールアドレス: string;
  活動記録件数: number;
  今月の登録件数: number;
  最終更新日時: string;
  期限超過件数: number;
};

/** 対応状況別の集計を作る */
export function buildStatusSummary(rows: ExportRow[]): { 対応状況: string; 件数: number }[] {
  const counts = new Map<string, number>();
  for (const row of rows) {
    counts.set(row.対応状況, (counts.get(row.対応状況) ?? 0) + 1);
  }
  return [...counts.entries()]
    .map(([status, count]) => ({ 対応状況: status, 件数: count }))
    .sort((a, b) => b.件数 - a.件数);
}

function styleSheet(sheet: ExcelJS.Worksheet, columns: { header: string; width: number }[]) {
  sheet.columns = columns.map((column) => ({
    header: column.header,
    key: column.header,
    width: column.width,
  }));

  const headerRow = sheet.getRow(1);
  headerRow.font = { bold: true };
  headerRow.alignment = { vertical: "middle", horizontal: "center" };
  headerRow.height = 22;
  headerRow.eachCell((cell) => {
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFEFF6FF" } };
    cell.border = { bottom: { style: "thin", color: { argb: "FFBFDBFE" } } };
  });
  sheet.views = [{ state: "frozen", ySplit: 1 }];
}

const COLUMN_WIDTHS: Record<ExportColumn, number> = {
  担当者名: 16,
  担当者メールアドレス: 28,
  氏名: 16,
  案件名: 24,
  最終コンタクト: 42,
  NEXTアクション: 42,
  NEXTアクション期限: 18,
  受注予定時期: 16,
  受注予定時期の精度: 16,
  対応状況: 14,
  補足メモ: 32,
  "下書き/登録済み": 14,
  登録日時: 22,
  更新日時: 22,
};

/**
 * Excel ファイルを生成する。
 * 見出しは太字・オートフィルター付き、列幅を調整済み。
 */
export async function buildXlsx(
  rows: ExportRow[],
  options: { summaries?: SummaryRow[]; sheetTitle?: string } = {},
): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "業務日報管理";
  workbook.created = new Date();

  const sheet = workbook.addWorksheet(options.sheetTitle ?? "全活動記録", {
    views: [{ state: "frozen", ySplit: 1 }],
  });
  styleSheet(
    sheet,
    EXPORT_COLUMNS.map((column) => ({ header: column, width: COLUMN_WIDTHS[column] })),
  );

  for (const row of rows) {
    sheet.addRow(EXPORT_COLUMNS.reduce<Record<string, string>>((accumulator, column) => {
      accumulator[column] = row[column];
      return accumulator;
    }, {}));
  }

  sheet.autoFilter = {
    from: { row: 1, column: 1 },
    to: { row: 1, column: EXPORT_COLUMNS.length },
  };
  sheet.eachRow((row, index) => {
    if (index === 1) return;
    row.alignment = { vertical: "top", wrapText: true };
  });

  if (options.summaries) {
    const summarySheet = workbook.addWorksheet("担当者別集計");
    styleSheet(summarySheet, [
      { header: "担当者名", width: 20 },
      { header: "メールアドレス", width: 30 },
      { header: "活動記録件数", width: 14 },
      { header: "今月の登録件数", width: 16 },
      { header: "最終更新日時", width: 24 },
      { header: "期限超過件数", width: 14 },
    ]);
    for (const summary of options.summaries) {
      summarySheet.addRow(summary);
    }
    summarySheet.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: 6 } };

    const statusSheet = workbook.addWorksheet("対応状況別集計");
    styleSheet(statusSheet, [
      { header: "対応状況", width: 20 },
      { header: "件数", width: 12 },
    ]);
    for (const summary of buildStatusSummary(rows)) {
      statusSheet.addRow(summary);
    }
  }

  const buffer = await workbook.xlsx.writeBuffer();
  return Buffer.from(buffer);
}

/** 例: activity_records_山田太郎_20260729_1430.xlsx */
export function buildExportFileName(
  format: ExportFormat,
  ownerName: string,
  now: Date = new Date(),
): string {
  return `activity_records_${safeFileNamePart(ownerName)}_${fileTimestamp(now)}.${format}`;
}

export const CONTENT_TYPES: Record<ExportFormat, string> = {
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  csv: "text/csv; charset=utf-8",
  json: "application/json; charset=utf-8",
  txt: "text/plain; charset=utf-8",
};

/** RFC 5987 に沿った Content-Disposition を作る（日本語ファイル名対応） */
export function contentDisposition(fileName: string): string {
  const asciiFallback = fileName.replace(/[^\x20-\x7e]/g, "_");
  return `attachment; filename="${asciiFallback}"; filename*=UTF-8''${encodeURIComponent(fileName)}`;
}
