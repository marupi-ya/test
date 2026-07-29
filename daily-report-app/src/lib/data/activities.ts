import "server-only";

import { createClient } from "@/lib/supabase/server";
import {
  ACTIVITY_SELECT,
  applyActivityFilters,
  applyActivitySort,
  pageRange,
  type ActivityFilters,
} from "@/lib/activities/filters";
import { PAGE_SIZE } from "@/lib/constants";
import { todayInJst } from "@/lib/format";
import type { ActivityRecord, NameOption, Profile } from "@/types/database";

export type ActivityListResult = {
  rows: ActivityRecord[];
  count: number;
  page: number;
  totalPages: number;
};

/** 活動記録の一覧を検索条件付きで取得する（RLS により参照範囲が自動的に制限される） */
export async function fetchActivityList(
  filters: ActivityFilters,
  options: { pageSize?: number; ownerId?: string } = {},
): Promise<ActivityListResult> {
  const supabase = await createClient();
  const pageSize = options.pageSize ?? PAGE_SIZE;

  let query = supabase.from("activity_records").select(ACTIVITY_SELECT, { count: "exact" });
  if (options.ownerId) query = query.eq("user_id", options.ownerId);
  query = applyActivityFilters(query, filters, todayInJst());
  query = applyActivitySort(query, filters.sort);

  const { from, to } = pageRange(filters.page, pageSize);
  const { data, count, error } = await query.range(from, to);

  if (error) {
    return { rows: [], count: 0, page: filters.page, totalPages: 1 };
  }

  const total = count ?? 0;
  return {
    rows: (data ?? []) as unknown as ActivityRecord[],
    count: total,
    page: filters.page,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
  };
}

/** 出力用に全件取得する（ページングなし・上限あり） */
export async function fetchActivityRecordsForExport(
  filters: ActivityFilters,
  options: { ownerId?: string; limit?: number } = {},
): Promise<ActivityRecord[]> {
  const supabase = await createClient();
  let query = supabase.from("activity_records").select(ACTIVITY_SELECT);
  if (options.ownerId) query = query.eq("user_id", options.ownerId);
  query = applyActivityFilters(query, filters, todayInJst());
  query = applyActivitySort(query, filters.sort);

  const { data, error } = await query.limit(options.limit ?? 5000);
  if (error) return [];
  return (data ?? []) as unknown as ActivityRecord[];
}

/** 条件に一致する件数だけを取得する */
export async function countActivityRecords(
  filters: ActivityFilters,
  options: { ownerId?: string } = {},
): Promise<number> {
  const supabase = await createClient();
  let query = supabase.from("activity_records").select("id", { count: "exact", head: true });
  if (options.ownerId) query = query.eq("user_id", options.ownerId);
  query = applyActivityFilters(query, filters, todayInJst());
  const { count } = await query;
  return count ?? 0;
}

/** 1 件取得。RLS により他人の記録は取得できない。 */
export async function fetchActivityRecord(id: string): Promise<ActivityRecord | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const supabase = await createClient();
  const { data } = await supabase
    .from("activity_records")
    .select(ACTIVITY_SELECT)
    .eq("id", id)
    .maybeSingle();
  return (data as unknown as ActivityRecord) ?? null;
}

/** プルダウン候補を取得する */
export async function fetchNameOptions(
  userId: string,
  options: { activeOnly?: boolean } = {},
): Promise<{ contacts: NameOption[]; projects: NameOption[] }> {
  const supabase = await createClient();

  const build = (table: string) => {
    let query = supabase.from(table).select("*").eq("user_id", userId);
    if (options.activeOnly) query = query.eq("is_active", true);
    return query.order("sort_order", { ascending: true }).order("created_at", { ascending: true });
  };

  const [contacts, projects] = await Promise.all([
    build("contact_name_options"),
    build("project_name_options"),
  ]);

  return {
    contacts: (contacts.data ?? []) as NameOption[],
    projects: (projects.data ?? []) as NameOption[],
  };
}

/** 活動記録の変更履歴 */
export async function fetchActivityHistories(recordId: string) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("activity_record_histories")
    .select("id,activity_record_id,changed_by,action_type,before_data,after_data,created_at")
    .eq("activity_record_id", recordId)
    .order("created_at", { ascending: false })
    .limit(50);
  return data ?? [];
}

/** 担当者一覧（管理者用） */
export async function fetchProfiles(): Promise<Profile[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("profiles")
    .select("*")
    .order("is_active", { ascending: false })
    .order("display_name", { ascending: true });
  return (data ?? []) as Profile[];
}
