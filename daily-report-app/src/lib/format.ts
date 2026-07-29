import { DATE_PRECISIONS, PRECISION_LABELS, type DatePrecision } from "@/lib/constants";

export const TIME_ZONE = "Asia/Tokyo";

type JstParts = { year: number; month: number; day: number; hour: number; minute: number };

const partsFormatter = new Intl.DateTimeFormat("ja-JP", {
  timeZone: TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

/** UTC で保存された日時を日本時間の年月日時分に分解する */
export function toJstParts(value: string | Date): JstParts {
  const date = typeof value === "string" ? new Date(value) : value;
  const parts = partsFormatter.formatToParts(date);
  const pick = (type: Intl.DateTimeFormatPartTypes) =>
    Number(parts.find((part) => part.type === type)?.value ?? "0");
  // 24時は 0 時として扱う（ja-JP + hour12:false の仕様差異対策）
  const hour = pick("hour") % 24;
  return { year: pick("year"), month: pick("month"), day: pick("day"), hour, minute: pick("minute") };
}

/** 日時表示: 2026年7月29日 14:30 */
export function formatDateTime(value: string | Date | null | undefined): string {
  if (!value) return "—";
  const date = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return "—";
  const { year, month, day, hour, minute } = toJstParts(date);
  return `${year}年${month}月${day}日 ${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
}

/**
 * 日付表示: 2026年7月29日
 * `YYYY-MM-DD` 形式（DB の date 型）はタイムゾーン変換せずそのまま表示する。
 */
export function formatDate(value: string | Date | null | undefined): string {
  if (!value) return "—";
  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const [year, month, day] = value.split("-").map(Number);
    return `${year}年${month}月${day}日`;
  }
  const date = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return "—";
  const { year, month, day } = toJstParts(date);
  return `${year}年${month}月${day}日`;
}

/** 受注予定時期を精度に合わせて表示する */
export function formatExpectedOrderDate(
  value: string | null | undefined,
  precision: string | null | undefined,
): string {
  const resolved: DatePrecision = DATE_PRECISIONS.includes(precision as DatePrecision)
    ? (precision as DatePrecision)
    : "unknown";
  if (resolved === "unknown" || !value) return PRECISION_LABELS.unknown;
  const [year, month, day] = value.split("-").map(Number);
  if (resolved === "year") return `${year}年`;
  if (resolved === "month") return `${year}年${month}月`;
  return `${year}年${month}月${day}日`;
}

/** 日本時間の「今日」を YYYY-MM-DD で返す */
export function todayInJst(now: Date = new Date()): string {
  const { year, month, day } = toJstParts(now);
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

/** 日本時間で n 日後の日付を YYYY-MM-DD で返す */
export function addDaysJst(days: number, now: Date = new Date()): string {
  const base = new Date(`${todayInJst(now)}T00:00:00Z`);
  base.setUTCDate(base.getUTCDate() + days);
  return base.toISOString().slice(0, 10);
}

/** 日本時間の当月の開始・終了時刻を UTC の ISO 文字列で返す（timestamptz の比較用） */
export function currentMonthRangeUtc(now: Date = new Date()): { start: string; end: string } {
  const { year, month } = toJstParts(now);
  const start = new Date(Date.UTC(year, month - 1, 1, 0, 0, 0) - 9 * 60 * 60 * 1000);
  const end = new Date(Date.UTC(month === 12 ? year + 1 : year, month === 12 ? 0 : month, 1, 0, 0, 0) - 9 * 60 * 60 * 1000);
  return { start: start.toISOString(), end: end.toISOString() };
}

/** 日本時間の「本日」の開始・終了時刻を UTC の ISO 文字列で返す */
export function todayRangeUtc(now: Date = new Date()): { start: string; end: string } {
  const { year, month, day } = toJstParts(now);
  const start = new Date(Date.UTC(year, month - 1, day, 0, 0, 0) - 9 * 60 * 60 * 1000);
  const end = new Date(start.getTime() + 24 * 60 * 60 * 1000);
  return { start: start.toISOString(), end: end.toISOString() };
}

/** 日付文字列（YYYY-MM-DD）を日本時間の 00:00 / 24:00 として UTC ISO に変換する */
export function jstDateToUtcStart(date: string): string {
  return new Date(`${date}T00:00:00+09:00`).toISOString();
}

export function jstDateToUtcEnd(date: string): string {
  const end = new Date(`${date}T00:00:00+09:00`);
  end.setUTCDate(end.getUTCDate() + 1);
  return end.toISOString();
}

/** ファイル名に使う日時（20260729_1430） */
export function fileTimestamp(now: Date = new Date()): string {
  const { year, month, day, hour, minute } = toJstParts(now);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${year}${p(month)}${p(day)}_${p(hour)}${p(minute)}`;
}

/** ファイル名として安全な文字列に整える */
export function safeFileNamePart(value: string): string {
  return (value || "user")
    .replace(/[\\/:*?"<>|\s]+/g, "_")
    .replace(/_+/g, "_")
    .replace(/^_|_$/g, "")
    .slice(0, 40) || "user";
}
