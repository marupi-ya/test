import Link from "next/link";
import { ArrowRight, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

/** 数値を大きく見せるカード。クリックすると絞り込み済み一覧へ移動する。 */
export function StatCard({
  label,
  value,
  unit = "件",
  href,
  icon: Icon,
  tone = "default",
  description,
}: {
  label: string;
  value: number | string;
  unit?: string;
  href?: string;
  icon?: LucideIcon;
  tone?: "default" | "warning" | "danger" | "success";
  description?: string;
}) {
  const toneClass = {
    default: "text-brand-600 bg-brand-50",
    warning: "text-amber-700 bg-amber-50",
    danger: "text-rose-700 bg-rose-50",
    success: "text-emerald-700 bg-emerald-50",
  }[tone];

  const body = (
    <>
      <div className="flex items-start justify-between gap-2">
        <p className="text-sm font-semibold text-slate-600">{label}</p>
        {Icon ? (
          <span className={cn("flex size-9 items-center justify-center rounded-xl", toneClass)}>
            <Icon className="size-5" aria-hidden="true" />
          </span>
        ) : null}
      </div>
      <p className="mt-3 flex items-baseline gap-1">
        <span className="text-3xl font-bold tabular-nums text-slate-900">{value}</span>
        <span className="text-sm text-slate-500">{unit}</span>
      </p>
      {description ? <p className="mt-1 text-xs text-slate-500">{description}</p> : null}
      {href ? (
        <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-brand-700">
          一覧を見る
          <ArrowRight className="size-3.5" aria-hidden="true" />
        </span>
      ) : null}
    </>
  );

  const className =
    "block rounded-2xl border border-line bg-white p-5 shadow-[0_1px_3px_rgba(15,23,42,0.06)] transition-shadow";

  if (!href) return <div className={className}>{body}</div>;

  return (
    <Link href={href} className={cn(className, "hover:border-brand-300 hover:shadow-md")}>
      {body}
    </Link>
  );
}
