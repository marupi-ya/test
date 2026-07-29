import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

/** ページネーション。件数が増えても表示件数を一定に保つ。 */
export function Pagination({
  page,
  totalPages,
  totalCount,
  basePath,
  params,
}: {
  page: number;
  totalPages: number;
  totalCount: number;
  basePath: string;
  params: URLSearchParams;
}) {
  if (totalPages <= 1) {
    return (
      <p className="py-3 text-center text-sm text-slate-500">全 {totalCount.toLocaleString()} 件</p>
    );
  }

  const href = (target: number) => {
    const next = new URLSearchParams(params);
    if (target <= 1) next.delete("page");
    else next.set("page", String(target));
    const query = next.toString();
    return query ? `${basePath}?${query}` : basePath;
  };

  const windowStart = Math.max(1, Math.min(page - 2, totalPages - 4));
  const pages = Array.from({ length: Math.min(5, totalPages) }, (_, index) => windowStart + index).filter(
    (value) => value >= 1 && value <= totalPages,
  );

  const itemClass =
    "inline-flex h-10 min-w-10 items-center justify-center rounded-lg border border-line bg-white px-3 text-sm font-semibold text-slate-600 transition-colors hover:bg-slate-50";

  return (
    <nav className="flex flex-col items-center gap-3 py-4" aria-label="ページ送り">
      <p className="text-sm text-slate-500">
        全 {totalCount.toLocaleString()} 件 / {page} ページ目（全 {totalPages} ページ）
      </p>
      <div className="flex flex-wrap items-center justify-center gap-1.5">
        {page > 1 ? (
          <Link href={href(page - 1)} className={itemClass} rel="prev">
            <ChevronLeft className="size-4" aria-hidden="true" />
            <span className="sr-only sm:not-sr-only sm:ml-1">前へ</span>
          </Link>
        ) : (
          <span className={cn(itemClass, "cursor-not-allowed opacity-40")} aria-disabled="true">
            <ChevronLeft className="size-4" aria-hidden="true" />
            <span className="sr-only sm:not-sr-only sm:ml-1">前へ</span>
          </span>
        )}
        {pages.map((value) => (
          <Link
            key={value}
            href={href(value)}
            aria-current={value === page ? "page" : undefined}
            className={cn(
              itemClass,
              value === page && "border-brand-600 bg-brand-600 text-white hover:bg-brand-700",
            )}
          >
            {value}
          </Link>
        ))}
        {page < totalPages ? (
          <Link href={href(page + 1)} className={itemClass} rel="next">
            <span className="sr-only sm:not-sr-only sm:mr-1">次へ</span>
            <ChevronRight className="size-4" aria-hidden="true" />
          </Link>
        ) : (
          <span className={cn(itemClass, "cursor-not-allowed opacity-40")} aria-disabled="true">
            <span className="sr-only sm:not-sr-only sm:mr-1">次へ</span>
            <ChevronRight className="size-4" aria-hidden="true" />
          </span>
        )}
      </div>
    </nav>
  );
}
