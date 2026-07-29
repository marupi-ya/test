import "server-only";

import { createClient } from "@/lib/supabase/server";
import { ACTIVITY_SELECT, DUE_SOON_DAYS, addDaysToDate } from "@/lib/activities/filters";
import { currentMonthRangeUtc, todayInJst, todayRangeUtc } from "@/lib/format";
import type { ActivityRecord } from "@/types/database";

export type DashboardStats = {
  total: number;
  createdThisMonth: number;
  updatedThisMonth: number;
  dueSoonCount: number;
  overdueCount: number;
  draftCount: number;
  dueSoon: ActivityRecord[];
  overdue: ActivityRecord[];
  upcomingOrders: ActivityRecord[];
  recentlyUpdated: ActivityRecord[];
};

const OPEN_STATUSES = "(completed,lost)";

/** 担当者ホーム画面用の集計 */
export async function fetchDashboardStats(userId: string): Promise<DashboardStats> {
  const supabase = await createClient();
  const today = todayInJst();
  const soon = addDaysToDate(today, DUE_SOON_DAYS);
  const month = currentMonthRangeUtc();

  const base = () =>
    supabase.from("activity_records").select("id", { count: "exact", head: true }).eq("user_id", userId).eq("is_deleted", false);

  const [total, createdThisMonth, updatedThisMonth, draftCount, overdueCount, dueSoonCount] =
    await Promise.all([
      base(),
      base().gte("created_at", month.start).lt("created_at", month.end),
      base().gte("updated_at", month.start).lt("updated_at", month.end),
      base().eq("is_draft", true),
      base().lt("next_action_due_date", today).not("status", "in", OPEN_STATUSES),
      base()
        .gte("next_action_due_date", today)
        .lte("next_action_due_date", soon)
        .not("status", "in", OPEN_STATUSES),
    ]);

  const listBase = () =>
    supabase
      .from("activity_records")
      .select(ACTIVITY_SELECT)
      .eq("user_id", userId)
      .eq("is_deleted", false);

  const [dueSoon, overdue, upcomingOrders, recentlyUpdated] = await Promise.all([
    listBase()
      .gte("next_action_due_date", today)
      .lte("next_action_due_date", soon)
      .not("status", "in", OPEN_STATUSES)
      .order("next_action_due_date", { ascending: true })
      .limit(5),
    listBase()
      .lt("next_action_due_date", today)
      .not("status", "in", OPEN_STATUSES)
      .order("next_action_due_date", { ascending: true })
      .limit(5),
    listBase()
      .gte("expected_order_date", today)
      .neq("expected_order_date_precision", "unknown")
      .not("status", "in", OPEN_STATUSES)
      .order("expected_order_date", { ascending: true })
      .limit(5),
    listBase().order("updated_at", { ascending: false }).limit(5),
  ]);

  return {
    total: total.count ?? 0,
    createdThisMonth: createdThisMonth.count ?? 0,
    updatedThisMonth: updatedThisMonth.count ?? 0,
    draftCount: draftCount.count ?? 0,
    dueSoonCount: dueSoonCount.count ?? 0,
    overdueCount: overdueCount.count ?? 0,
    dueSoon: (dueSoon.data ?? []) as unknown as ActivityRecord[],
    overdue: (overdue.data ?? []) as unknown as ActivityRecord[],
    upcomingOrders: (upcomingOrders.data ?? []) as unknown as ActivityRecord[],
    recentlyUpdated: (recentlyUpdated.data ?? []) as unknown as ActivityRecord[],
  };
}

export type AdminStats = {
  userCount: number;
  activeUserCount: number;
  inactiveUserCount: number;
  totalRecords: number;
  createdThisMonth: number;
  updatedToday: number;
  overdueCount: number;
  perUser: {
    user_id: string;
    display_name: string;
    email: string;
    role: string;
    is_active: boolean;
    last_login_at: string | null;
    record_count: number;
    draft_count: number;
    month_count: number;
    overdue_count: number;
    last_record_updated_at: string | null;
  }[];
  recentlyUpdated: ActivityRecord[];
  upcomingOrders: ActivityRecord[];
};

/** 管理者ホーム画面用の集計 */
export async function fetchAdminStats(): Promise<AdminStats> {
  const supabase = await createClient();
  const today = todayInJst();
  const month = currentMonthRangeUtc();
  const todayRange = todayRangeUtc();

  const base = () =>
    supabase.from("activity_records").select("id", { count: "exact", head: true }).eq("is_deleted", false);

  const [profiles, totalRecords, createdThisMonth, updatedToday, overdueCount, stats] =
    await Promise.all([
      supabase.from("profiles").select("id,is_active", { count: "exact" }),
      base(),
      base().gte("created_at", month.start).lt("created_at", month.end),
      base().gte("updated_at", todayRange.start).lt("updated_at", todayRange.end),
      base().lt("next_action_due_date", today).not("status", "in", OPEN_STATUSES),
      supabase.from("user_activity_stats").select("*").order("record_count", { ascending: false }),
    ]);

  const listBase = () =>
    supabase.from("activity_records").select(ACTIVITY_SELECT).eq("is_deleted", false);

  const [recentlyUpdated, upcomingOrders] = await Promise.all([
    listBase().order("updated_at", { ascending: false }).limit(8),
    listBase()
      .gte("expected_order_date", today)
      .neq("expected_order_date_precision", "unknown")
      .not("status", "in", OPEN_STATUSES)
      .order("expected_order_date", { ascending: true })
      .limit(8),
  ]);

  const profileRows = (profiles.data ?? []) as { id: string; is_active: boolean }[];

  return {
    userCount: profileRows.length,
    activeUserCount: profileRows.filter((row) => row.is_active).length,
    inactiveUserCount: profileRows.filter((row) => !row.is_active).length,
    totalRecords: totalRecords.count ?? 0,
    createdThisMonth: createdThisMonth.count ?? 0,
    updatedToday: updatedToday.count ?? 0,
    overdueCount: overdueCount.count ?? 0,
    perUser: (stats.data ?? []) as AdminStats["perUser"],
    recentlyUpdated: (recentlyUpdated.data ?? []) as unknown as ActivityRecord[],
    upcomingOrders: (upcomingOrders.data ?? []) as unknown as ActivityRecord[],
  };
}
