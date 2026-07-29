import { ACTIVITY_STATUSES, PAGE_SIZE, SORT_OPTIONS, type ActivityStatus, type SortKey } from "@/lib/constants";
import { jstDateToUtcEnd, jstDateToUtcStart } from "@/lib/format";

export type DraftFilter = "all" | "draft" | "submitted";
/** 削除済みデータの表示切り替え（管理者のみ使用） */
export type DeletedFilter = "active" | "deleted";

/** 「期限が近い」とみなす日数 */
export const DUE_SOON_DAYS = 7;

/** YYYY-MM-DD に日数を加算する */
export function addDaysToDate(date: string, days: number): string {
  const base = new Date(`${date}T00:00:00Z`);
  base.setUTCDate(base.getUTCDate() + days);
  return base.toISOString().slice(0, 10);
}

export type ActivityFilters = {
  /** フリーワード */
  q: string;
  /** 氏名候補 ID（担当者画面） */
  contactId: string;
  /** 案件名候補 ID（担当者画面） */
  projectId: string;
  /** 氏名（管理者画面のフリーテキスト） */
  contactName: string;
  /** 案件名（管理者画面のフリーテキスト） */
  projectName: string;
  statuses: ActivityStatus[];
  draft: DraftFilter;
  /** 削除済みを表示するか（管理者のみ） */
  deleted: DeletedFilter;
  createdFrom: string;
  createdTo: string;
  updatedFrom: string;
  updatedTo: string;
  dueFrom: string;
  dueTo: string;
  expectedFrom: string;
  expectedTo: string;
  /** 管理者のみ: 担当者で絞り込み */
  userIds: string[];
  /** 管理者のみ: 担当者メールアドレス（部分一致） */
  userEmail: string;
  sort: SortKey;
  page: number;
  overdueOnly: boolean;
  dueSoonOnly: boolean;
};

export type SearchParamsInput = Record<string, string | string[] | undefined>;

const SORT_KEYS = SORT_OPTIONS.map((option) => option.value) as readonly string[];

function single(value: string | string[] | undefined): string {
  if (Array.isArray(value)) return value[0] ?? "";
  return (value ?? "").trim();
}

function many(value: string | string[] | undefined): string[] {
  if (Array.isArray(value)) return value.flatMap((item) => item.split(",")).filter(Boolean);
  if (!value) return [];
  return value.split(",").map((item) => item.trim()).filter(Boolean);
}

export const EMPTY_FILTERS: ActivityFilters = {
  q: "",
  contactId: "",
  projectId: "",
  contactName: "",
  projectName: "",
  statuses: [],
  draft: "all",
  deleted: "active",
  createdFrom: "",
  createdTo: "",
  updatedFrom: "",
  updatedTo: "",
  dueFrom: "",
  dueTo: "",
  expectedFrom: "",
  expectedTo: "",
  userIds: [],
  userEmail: "",
  sort: "created_desc",
  page: 1,
  overdueOnly: false,
  dueSoonOnly: false,
};

/** URL のクエリ文字列から検索条件を組み立てる */
export function parseActivityFilters(params: SearchParamsInput): ActivityFilters {
  const sort = single(params.sort);
  const page = Number(single(params.page) || "1");
  return {
    q: single(params.q).slice(0, 100),
    contactId: single(params.contactId),
    projectId: single(params.projectId),
    contactName: single(params.contactName).slice(0, 100),
    projectName: single(params.projectName).slice(0, 100),
    statuses: many(params.status).filter((value): value is ActivityStatus =>
      (ACTIVITY_STATUSES as readonly string[]).includes(value),
    ),
    draft: (["all", "draft", "submitted"] as const).includes(single(params.draft) as DraftFilter)
      ? (single(params.draft) as DraftFilter)
      : "all",
    deleted: single(params.deleted) === "deleted" ? "deleted" : "active",
    createdFrom: single(params.createdFrom),
    createdTo: single(params.createdTo),
    updatedFrom: single(params.updatedFrom),
    updatedTo: single(params.updatedTo),
    dueFrom: single(params.dueFrom),
    dueTo: single(params.dueTo),
    expectedFrom: single(params.expectedFrom),
    expectedTo: single(params.expectedTo),
    userIds: many(params.userId),
    userEmail: single(params.userEmail).slice(0, 255),
    sort: SORT_KEYS.includes(sort) ? (sort as SortKey) : "created_desc",
    page: Number.isFinite(page) && page > 0 ? Math.floor(page) : 1,
    overdueOnly: single(params.overdue) === "1",
    dueSoonOnly: single(params.dueSoon) === "1",
  };
}

/** 検索条件を URL クエリへ戻す（ページ番号は任意で上書き） */
export function filtersToSearchParams(
  filters: Partial<ActivityFilters>,
  overrides: Partial<Record<string, string>> = {},
): URLSearchParams {
  const params = new URLSearchParams();
  const set = (key: string, value: string) => {
    if (value) params.set(key, value);
  };
  set("q", filters.q ?? "");
  set("contactId", filters.contactId ?? "");
  set("projectId", filters.projectId ?? "");
  set("contactName", filters.contactName ?? "");
  set("projectName", filters.projectName ?? "");
  if (filters.statuses?.length) params.set("status", filters.statuses.join(","));
  if (filters.draft && filters.draft !== "all") params.set("draft", filters.draft);
  if (filters.deleted === "deleted") params.set("deleted", "deleted");
  set("createdFrom", filters.createdFrom ?? "");
  set("createdTo", filters.createdTo ?? "");
  set("updatedFrom", filters.updatedFrom ?? "");
  set("updatedTo", filters.updatedTo ?? "");
  set("dueFrom", filters.dueFrom ?? "");
  set("dueTo", filters.dueTo ?? "");
  set("expectedFrom", filters.expectedFrom ?? "");
  set("expectedTo", filters.expectedTo ?? "");
  if (filters.userIds?.length) params.set("userId", filters.userIds.join(","));
  set("userEmail", filters.userEmail ?? "");
  if (filters.sort && filters.sort !== "created_desc") params.set("sort", filters.sort);
  if (filters.page && filters.page > 1) params.set("page", String(filters.page));
  if (filters.overdueOnly) params.set("overdue", "1");
  if (filters.dueSoonOnly) params.set("dueSoon", "1");
  for (const [key, value] of Object.entries(overrides)) {
    if (value === undefined || value === "") params.delete(key);
    else params.set(key, value);
  }
  return params;
}

/** 「条件をクリア」ボタンの表示判定 */
export function hasActiveFilters(filters: ActivityFilters): boolean {
  return Boolean(
    filters.q ||
      filters.contactId ||
      filters.projectId ||
      filters.contactName ||
      filters.projectName ||
      filters.statuses.length ||
      filters.draft !== "all" ||
      filters.deleted !== "active" ||
      filters.createdFrom ||
      filters.createdTo ||
      filters.updatedFrom ||
      filters.updatedTo ||
      filters.dueFrom ||
      filters.dueTo ||
      filters.expectedFrom ||
      filters.expectedTo ||
      filters.userIds.length ||
      filters.userEmail ||
      filters.overdueOnly ||
      filters.dueSoonOnly,
  );
}

/**
 * PostgREST の `or` 構文を壊す文字を取り除く。
 * 値はすべてプレースホルダ経由で PostgREST に渡されるため SQL インジェクションは発生しないが、
 * 構文エラーを防ぐために記号を除去する。
 */
export function sanitizeKeyword(value: string): string {
  return value.replace(/[,()"'\\%]/g, " ").trim().slice(0, 100);
}

type FilterableQuery = {
  eq: (column: string, value: unknown) => FilterableQuery;
  neq: (column: string, value: unknown) => FilterableQuery;
  in: (column: string, values: readonly unknown[]) => FilterableQuery;
  gte: (column: string, value: unknown) => FilterableQuery;
  lt: (column: string, value: unknown) => FilterableQuery;
  lte: (column: string, value: unknown) => FilterableQuery;
  ilike: (column: string, pattern: string) => FilterableQuery;
  not: (column: string, operator: string, value: unknown) => FilterableQuery;
  or: (filters: string) => FilterableQuery;
};

type SortableQuery = {
  order: (column: string, options?: { ascending?: boolean; nullsFirst?: boolean }) => SortableQuery;
};

/** 活動記録の検索条件を Supabase クエリに適用する */
export function applyActivityFilters<Q>(query: Q, filters: ActivityFilters, today?: string): Q {
  let q = query as FilterableQuery;

  q = q.eq("is_deleted", filters.deleted === "deleted");

  if (filters.draft === "draft") q = q.eq("is_draft", true);
  if (filters.draft === "submitted") q = q.eq("is_draft", false);

  if (filters.statuses.length > 0) q = q.in("status", filters.statuses);
  if (filters.userIds.length === 1) q = q.eq("user_id", filters.userIds[0]);
  else if (filters.userIds.length > 1) q = q.in("user_id", filters.userIds);

  if (filters.contactId) q = q.eq("contact_name_id", filters.contactId);
  if (filters.projectId) q = q.eq("project_name_id", filters.projectId);

  const contactName = sanitizeKeyword(filters.contactName);
  if (contactName) q = q.ilike("contact_name_text", `%${contactName}%`);
  const projectName = sanitizeKeyword(filters.projectName);
  if (projectName) q = q.ilike("project_name_text", `%${projectName}%`);

  const keyword = sanitizeKeyword(filters.q);
  if (keyword) {
    const pattern = `*${keyword}*`;
    q = q.or(
      [
        `contact_name_text.ilike.${pattern}`,
        `project_name_text.ilike.${pattern}`,
        `last_contact.ilike.${pattern}`,
        `next_action.ilike.${pattern}`,
        `memo.ilike.${pattern}`,
      ].join(","),
    );
  }

  if (filters.createdFrom) q = q.gte("created_at", jstDateToUtcStart(filters.createdFrom));
  if (filters.createdTo) q = q.lt("created_at", jstDateToUtcEnd(filters.createdTo));
  if (filters.updatedFrom) q = q.gte("updated_at", jstDateToUtcStart(filters.updatedFrom));
  if (filters.updatedTo) q = q.lt("updated_at", jstDateToUtcEnd(filters.updatedTo));

  if (filters.dueFrom) q = q.gte("next_action_due_date", filters.dueFrom);
  if (filters.dueTo) q = q.lte("next_action_due_date", filters.dueTo);
  if (filters.expectedFrom) q = q.gte("expected_order_date", filters.expectedFrom);
  if (filters.expectedTo) q = q.lte("expected_order_date", filters.expectedTo);

  if (today && filters.overdueOnly) {
    q = q.lt("next_action_due_date", today).not("status", "in", "(completed,lost)");
  }
  if (today && filters.dueSoonOnly) {
    q = q
      .gte("next_action_due_date", today)
      .lte("next_action_due_date", addDaysToDate(today, DUE_SOON_DAYS))
      .not("status", "in", "(completed,lost)");
  }

  return q as unknown as Q;
}

/** 並び替えを適用する */
export function applyActivitySort<Q>(query: Q, sort: SortKey): Q {
  const q = query as SortableQuery;
  switch (sort) {
    case "created_asc":
      return q.order("created_at", { ascending: true }) as unknown as Q;
    case "updated_desc":
      return q.order("updated_at", { ascending: false }) as unknown as Q;
    case "due_asc":
      return q
        .order("next_action_due_date", { ascending: true, nullsFirst: false })
        .order("created_at", { ascending: false }) as unknown as Q;
    case "expected_asc":
      return q
        .order("expected_order_date", { ascending: true, nullsFirst: false })
        .order("created_at", { ascending: false }) as unknown as Q;
    case "project_asc":
      return q
        .order("project_name_text", { ascending: true })
        .order("created_at", { ascending: false }) as unknown as Q;
    case "created_desc":
    default:
      return q.order("created_at", { ascending: false }) as unknown as Q;
  }
}

export function pageRange(page: number, pageSize: number = PAGE_SIZE): { from: number; to: number } {
  const safePage = page > 0 ? page : 1;
  const from = (safePage - 1) * pageSize;
  return { from, to: from + pageSize - 1 };
}

export const ACTIVITY_SELECT =
  "id,user_id,contact_name_id,project_name_id,contact_name_text,project_name_text,last_contact,next_action,next_action_due_date,expected_order_date,expected_order_date_precision,status,memo,is_draft,is_deleted,created_at,updated_at,deleted_at";
