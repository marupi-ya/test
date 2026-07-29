import { NextResponse, type NextRequest } from "next/server";
import { getSessionContext, writeAuditLog } from "@/lib/auth";
import { fetchActivityRecordsForExport, fetchProfiles } from "@/lib/data/activities";
import { createClient } from "@/lib/supabase/server";
import { parseActivityFilters } from "@/lib/activities/filters";
import { formatDateTime } from "@/lib/format";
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
  type SummaryRow,
} from "@/lib/export/builders";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/** 管理者向け: 全担当者の活動記録を出力する */
export async function GET(request: NextRequest) {
  const context = await getSessionContext();
  // サーバー側で管理者権限を検証する
  if (!context || !context.profile.is_active || context.profile.role !== "admin") {
    return NextResponse.json({ error: "権限がありません。" }, { status: 403 });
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

  const [records, profiles] = await Promise.all([
    fetchActivityRecordsForExport(filters, { limit: 20000 }),
    fetchProfiles(),
  ]);

  const owners = Object.fromEntries(
    profiles.map((profile) => [
      profile.id,
      { display_name: profile.display_name || profile.email, email: profile.email },
    ]),
  );
  const rows = toExportRows(records, owners);

  const supabase = await createClient();
  const { data: stats } = await supabase
    .from("user_activity_stats")
    .select("display_name,email,record_count,month_count,last_record_updated_at,overdue_count")
    .order("record_count", { ascending: false });

  const summaries: SummaryRow[] = (stats ?? []).map((stat) => ({
    担当者名: stat.display_name ?? "",
    メールアドレス: stat.email ?? "",
    活動記録件数: Number(stat.record_count ?? 0),
    今月の登録件数: Number(stat.month_count ?? 0),
    最終更新日時: stat.last_record_updated_at ? formatDateTime(stat.last_record_updated_at) : "",
    期限超過件数: Number(stat.overdue_count ?? 0),
  }));

  const scopeName =
    filters.userIds.length === 1
      ? (owners[filters.userIds[0]]?.display_name ?? "担当者指定")
      : filters.userIds.length > 1
        ? `担当者${filters.userIds.length}名`
        : "全担当者";
  const fileName = buildExportFileName(format, scopeName);

  await writeAuditLog({
    action: "export",
    targetType: "activity_record",
    metadata: { format, count: rows.length, scope: "admin", userIds: filters.userIds },
  });

  const headers = {
    "Content-Type": CONTENT_TYPES[format],
    "Content-Disposition": contentDisposition(fileName),
    "Cache-Control": "no-store",
  };

  if (format === "xlsx") {
    const buffer = await buildXlsx(rows, { summaries });
    return new NextResponse(new Uint8Array(buffer), { headers });
  }

  const body =
    format === "csv"
      ? buildCsv(rows)
      : format === "json"
        ? buildJson(rows)
        : buildTxt(rows, "全活動記録一覧");
  return new NextResponse(body, { headers });
}
