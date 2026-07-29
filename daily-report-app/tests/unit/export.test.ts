import { describe, expect, it } from "vitest";
import ExcelJS from "exceljs";
import {
  BOM,
  EXPORT_COLUMNS,
  buildCsv,
  buildExportFileName,
  buildJson,
  buildStatusSummary,
  buildTxt,
  buildXlsx,
  contentDisposition,
  toExportRows,
} from "@/lib/export/builders";
import type { ActivityRecord } from "@/types/database";

const RECORDS: ActivityRecord[] = [
  {
    id: "1",
    user_id: "user-1",
    contact_name_id: "c1",
    project_name_id: "p1",
    contact_name_text: "山田太郎",
    project_name_text: "新社屋, 建設案件",
    last_contact: "7月29日に電話。\n折り返し待ち。",
    next_action: '見積書を"送付"する',
    next_action_due_date: "2026-08-02",
    expected_order_date: "2026-09-01",
    expected_order_date_precision: "month",
    status: "in_progress",
    memo: "備考",
    is_draft: false,
    is_deleted: false,
    created_at: "2026-07-29T05:30:00Z",
    updated_at: "2026-07-29T06:00:00Z",
    deleted_at: null,
  },
  {
    id: "2",
    user_id: "user-1",
    contact_name_id: null,
    project_name_id: null,
    contact_name_text: "",
    project_name_text: "",
    last_contact: "",
    next_action: "",
    next_action_due_date: null,
    expected_order_date: null,
    expected_order_date_precision: "unknown",
    status: "completed",
    memo: "",
    is_draft: true,
    is_deleted: false,
    created_at: "2026-07-20T01:00:00Z",
    updated_at: "2026-07-20T01:00:00Z",
    deleted_at: null,
  },
];

const OWNERS = { "user-1": { display_name: "営業 一郎", email: "eigyo@example.com" } };
const ROWS = toExportRows(RECORDS, OWNERS);

describe("出力用の行データ", () => {
  it("必要な項目をすべて含む", () => {
    expect(Object.keys(ROWS[0])).toEqual([...EXPORT_COLUMNS]);
  });

  it("日本語表記へ変換する", () => {
    expect(ROWS[0].担当者名).toBe("営業 一郎");
    expect(ROWS[0].対応状況).toBe("対応中");
    expect(ROWS[0].受注予定時期).toBe("2026年9月");
    expect(ROWS[0].受注予定時期の精度).toBe("年・月");
    expect(ROWS[0]["下書き/登録済み"]).toBe("登録済み");
    expect(ROWS[0].登録日時).toBe("2026年7月29日 14:30");
    expect(ROWS[1]["下書き/登録済み"]).toBe("下書き");
    expect(ROWS[1].受注予定時期).toBe("未定");
  });
});

describe("CSV 出力", () => {
  const csv = buildCsv(ROWS);

  it("文字化け防止の BOM で始まる", () => {
    expect(csv.startsWith(BOM)).toBe(true);
  });

  it("見出し行を含む", () => {
    expect(csv.split("\r\n")[0]).toContain("担当者名");
  });

  it("カンマ・改行・引用符をエスケープする", () => {
    expect(csv).toContain('"新社屋, 建設案件"');
    expect(csv).toContain('"見積書を""送付""する"');
  });
});

describe("JSON 出力", () => {
  it("件数と記録を含む", () => {
    const parsed = JSON.parse(buildJson(ROWS));
    expect(parsed.count).toBe(2);
    expect(parsed.time_zone).toBe("Asia/Tokyo");
    expect(parsed.records[0].案件名).toBe("新社屋, 建設案件");
  });
});

describe("TXT 出力", () => {
  const txt = buildTxt(ROWS);

  it("BOM 付きで件数と項目名を含む", () => {
    expect(txt.startsWith(BOM)).toBe(true);
    expect(txt).toContain("出力件数: 2件");
    expect(txt).toContain("案件名: 新社屋, 建設案件");
  });
});

describe("Excel 出力", () => {
  it("見出しの太字・オートフィルター・列幅が設定される", async () => {
    const buffer = await buildXlsx(ROWS, {
      summaries: [
        {
          担当者名: "営業 一郎",
          メールアドレス: "eigyo@example.com",
          活動記録件数: 2,
          今月の登録件数: 2,
          最終更新日時: "2026年7月29日 15:00",
          期限超過件数: 0,
        },
      ],
    });

    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(buffer as unknown as ArrayBuffer);

    expect(workbook.worksheets.map((sheet) => sheet.name)).toEqual([
      "全活動記録",
      "担当者別集計",
      "対応状況別集計",
    ]);

    const sheet = workbook.getWorksheet("全活動記録")!;
    const header = sheet.getRow(1);
    expect(header.font?.bold).toBe(true);
    expect(header.getCell(1).value).toBe("担当者名");
    expect(sheet.autoFilter).toBeTruthy();
    expect(sheet.getColumn(1).width).toBeGreaterThan(0);
    // 見出し + データ2件
    expect(sheet.rowCount).toBe(3);
    expect(sheet.getRow(2).getCell(3).value).toBe("山田太郎");
  });
});

describe("集計", () => {
  it("対応状況ごとに件数を数える", () => {
    expect(buildStatusSummary(ROWS)).toEqual([
      { 対応状況: "対応中", 件数: 1 },
      { 対応状況: "完了", 件数: 1 },
    ]);
  });
});

describe("ファイル名とヘッダー", () => {
  it("出力日時と担当者名を含む", () => {
    expect(buildExportFileName("xlsx", "営業 一郎", new Date("2026-07-29T05:30:00Z"))).toBe(
      "activity_records_営業_一郎_20260729_1430.xlsx",
    );
  });

  it("日本語ファイル名を Content-Disposition に安全に載せる", () => {
    const header = contentDisposition("activity_records_営業_20260729.csv");
    expect(header).toContain("filename*=UTF-8''");
    expect(header).toContain('filename="activity_records____20260729.csv"');
  });
});
