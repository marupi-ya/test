import { NextResponse, type NextRequest } from "next/server";
import { getSessionContext, writeAuditLog } from "@/lib/auth";
import { fetchActivityRecordsForExport } from "@/lib/data/activities";
import { parseActivityFilters } from "@/lib/activities/filters";
import {
  CONTENT_TYPES,
  EXPORT_FORMATS,
  buildCsv,
  buildExportFileName,
  buildJson,
  buildTxt,
  buildXlsx,
  contentDisposition,
  toExportRows,
  type ExportFormat,
} from "@/lib/export/builders";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/** 担当者本人の活動記録のみを出力する */
export async function GET(request: NextRequest) {
  const context = await getSessionContext();
  if (!context || !context.profile.is_active) {
    return NextResponse.json({ error: "認証が必要です。" }, { status: 401 });
  }

  const searchParams = request.nextUrl.searchParams;
  const format = searchParams.get("format") as ExportFormat | null;
  if (!format || !EXPORT_FORMATS.includes(format)) {
    return NextResponse.json({ error: "出力形式が正しくありません。" }, { status: 400 });
  }

  const params: Record<string, string | string[]> = {};
  for (const key of new Set(searchParams.keys())) {
    const values = searchParams.getAll(key);
    params[key] = values.length > 1 ? values : values[0];
  }
  const filters = parseActivityFilters(params);
  // 他人のデータを指定されても必ず自分の記録に限定する
  filters.userIds = [];
  filters.deleted = "active";

  const records = await fetchActivityRecordsForExport(filters, { ownerId: context.userId });
  const owners = {
    [context.userId]: {
      display_name: context.profile.display_name || context.profile.email,
      email: context.profile.email,
    },
  };
  const rows = toExportRows(records, owners);
  const fileName = buildExportFileName(format, context.profile.display_name || context.profile.email);

  await writeAuditLog({
    action: "export",
    targetType: "activity_record",
    metadata: { format, count: rows.length, scope: "self" },
  });

  const headers = {
    "Content-Type": CONTENT_TYPES[format],
    "Content-Disposition": contentDisposition(fileName),
    "Cache-Control": "no-store",
  };

  if (format === "xlsx") {
    const buffer = await buildXlsx(rows);
    return new NextResponse(new Uint8Array(buffer), { headers });
  }

  const body =
    format === "csv" ? buildCsv(rows) : format === "json" ? buildJson(rows) : buildTxt(rows);
  return new NextResponse(body, { headers });
}
