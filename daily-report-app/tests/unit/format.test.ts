import { describe, expect, it } from "vitest";
import {
  addDaysJst,
  currentMonthRangeUtc,
  fileTimestamp,
  formatDate,
  formatDateTime,
  formatExpectedOrderDate,
  jstDateToUtcEnd,
  jstDateToUtcStart,
  safeFileNamePart,
  todayInJst,
} from "@/lib/format";

describe("日本時間での表示", () => {
  it("UTC の日時を日本時間で表示する", () => {
    // 2026-07-29T05:30:00Z = 日本時間 2026年7月29日 14:30
    expect(formatDateTime("2026-07-29T05:30:00Z")).toBe("2026年7月29日 14:30");
  });

  it("日付をまたぐ UTC 時刻を正しく変換する", () => {
    // 2026-07-28T15:30:00Z = 日本時間 2026年7月29日 0:30
    expect(formatDateTime("2026-07-28T15:30:00Z")).toBe("2026年7月29日 00:30");
  });

  it("date 型の値はタイムゾーン変換せずに表示する", () => {
    expect(formatDate("2026-07-29")).toBe("2026年7月29日");
  });

  it("未入力は — で表示する", () => {
    expect(formatDate(null)).toBe("—");
    expect(formatDateTime(undefined)).toBe("—");
  });

  it("受注予定時期を精度に合わせて表示する", () => {
    expect(formatExpectedOrderDate("2026-01-01", "year")).toBe("2026年");
    expect(formatExpectedOrderDate("2026-09-01", "month")).toBe("2026年9月");
    expect(formatExpectedOrderDate("2026-09-15", "day")).toBe("2026年9月15日");
    expect(formatExpectedOrderDate(null, "unknown")).toBe("未定");
  });
});

describe("日本時間の日付計算", () => {
  it("UTC で日付が変わる直前でも日本時間の日付を返す", () => {
    expect(todayInJst(new Date("2026-07-28T15:00:00Z"))).toBe("2026-07-29");
    expect(todayInJst(new Date("2026-07-29T14:59:00Z"))).toBe("2026-07-29");
  });

  it("日数を加算できる", () => {
    expect(addDaysJst(7, new Date("2026-07-29T05:00:00Z"))).toBe("2026-08-05");
  });

  it("当月の範囲を UTC で返す", () => {
    const range = currentMonthRangeUtc(new Date("2026-07-29T05:00:00Z"));
    expect(range.start).toBe("2026-06-30T15:00:00.000Z");
    expect(range.end).toBe("2026-07-31T15:00:00.000Z");
  });

  it("日付範囲の検索条件を UTC に変換する", () => {
    expect(jstDateToUtcStart("2026-07-29")).toBe("2026-07-28T15:00:00.000Z");
    expect(jstDateToUtcEnd("2026-07-29")).toBe("2026-07-29T15:00:00.000Z");
  });
});

describe("ファイル名", () => {
  it("出力日時を YYYYMMDD_HHmm 形式にする", () => {
    expect(fileTimestamp(new Date("2026-07-29T05:30:00Z"))).toBe("20260729_1430");
  });

  it("ファイル名に使えない文字を置き換える", () => {
    expect(safeFileNamePart("山田 太郎/営業")).toBe("山田_太郎_営業");
    expect(safeFileNamePart("")).toBe("user");
  });
});
