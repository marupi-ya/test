import { describe, expect, it } from "vitest";
import {
  applyActivityFilters,
  applyActivitySort,
  filtersToSearchParams,
  hasActiveFilters,
  pageRange,
  parseActivityFilters,
  sanitizeKeyword,
  EMPTY_FILTERS,
} from "@/lib/activities/filters";

type Call = { method: string; args: unknown[] };

/** Supabase のクエリビルダーを模したスタブ */
function createQueryStub() {
  const calls: Call[] = [];
  const handler: ProxyHandler<object> = {
    get(_target, property) {
      return (...args: unknown[]) => {
        calls.push({ method: String(property), args });
        return proxy;
      };
    },
  };
  const proxy = new Proxy({}, handler);
  return { proxy, calls };
}

describe("検索条件の解析", () => {
  it("クエリ文字列から条件を組み立てる", () => {
    const filters = parseActivityFilters({
      q: "見積",
      status: "in_progress,completed",
      draft: "draft",
      sort: "due_asc",
      page: "3",
      createdFrom: "2026-07-01",
    });
    expect(filters.q).toBe("見積");
    expect(filters.statuses).toEqual(["in_progress", "completed"]);
    expect(filters.draft).toBe("draft");
    expect(filters.sort).toBe("due_asc");
    expect(filters.page).toBe(3);
    expect(filters.createdFrom).toBe("2026-07-01");
  });

  it("不正な値は既定値へフォールバックする", () => {
    const filters = parseActivityFilters({ status: "invalid", sort: "hack", page: "-5", draft: "x" });
    expect(filters.statuses).toEqual([]);
    expect(filters.sort).toBe("created_desc");
    expect(filters.page).toBe(1);
    expect(filters.draft).toBe("all");
  });

  it("条件を URL へ戻せる", () => {
    const params = filtersToSearchParams({
      ...EMPTY_FILTERS,
      q: "見積",
      statuses: ["completed"],
      page: 2,
    });
    expect(params.get("q")).toBe("見積");
    expect(params.get("status")).toBe("completed");
    expect(params.get("page")).toBe("2");
  });

  it("条件の有無を判定できる", () => {
    expect(hasActiveFilters(EMPTY_FILTERS)).toBe(false);
    expect(hasActiveFilters({ ...EMPTY_FILTERS, q: "見積" })).toBe(true);
  });
});

describe("キーワードの無害化", () => {
  it("PostgREST の構文を壊す記号を取り除く", () => {
    expect(sanitizeKeyword("a,b(c)\"d'e%f")).toBe("a b c  d e f");
  });
});

describe("クエリへの適用", () => {
  it("削除済みを常に除外する", () => {
    const { proxy, calls } = createQueryStub();
    applyActivityFilters(proxy, EMPTY_FILTERS);
    expect(calls[0]).toEqual({ method: "eq", args: ["is_deleted", false] });
  });

  it("対応状況・下書き・期間の条件を適用する", () => {
    const { proxy, calls } = createQueryStub();
    applyActivityFilters(proxy, {
      ...EMPTY_FILTERS,
      statuses: ["in_progress"],
      draft: "submitted",
      createdFrom: "2026-07-01",
      dueTo: "2026-08-31",
    });
    const methods = calls.map((call) => `${call.method}:${call.args[0]}`);
    expect(methods).toContain("eq:is_draft");
    expect(methods).toContain("in:status");
    expect(methods).toContain("gte:created_at");
    expect(methods).toContain("lte:next_action_due_date");
  });

  it("フリーワードは複数カラムの OR 条件になる", () => {
    const { proxy, calls } = createQueryStub();
    applyActivityFilters(proxy, { ...EMPTY_FILTERS, q: "見積" });
    const orCall = calls.find((call) => call.method === "or");
    expect(orCall).toBeDefined();
    expect(String(orCall?.args[0])).toContain("project_name_text.ilike.*見積*");
    expect(String(orCall?.args[0])).toContain("memo.ilike.*見積*");
  });

  it("期限超過の絞り込みでは完了・失注を除外する", () => {
    const { proxy, calls } = createQueryStub();
    applyActivityFilters(proxy, { ...EMPTY_FILTERS, overdueOnly: true }, "2026-07-29");
    const methods = calls.map((call) => call.method);
    expect(methods).toContain("lt");
    expect(calls.some((call) => call.method === "not" && call.args[2] === "(completed,lost)")).toBe(true);
  });

  it("並び替えを適用できる", () => {
    const { proxy, calls } = createQueryStub();
    applyActivitySort(proxy, "project_asc");
    expect(calls[0].args[0]).toBe("project_name_text");
  });
});

describe("ページング", () => {
  it("ページ番号から取得範囲を計算する", () => {
    expect(pageRange(1, 20)).toEqual({ from: 0, to: 19 });
    expect(pageRange(3, 20)).toEqual({ from: 40, to: 59 });
  });
});
