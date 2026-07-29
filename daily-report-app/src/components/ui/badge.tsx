import * as React from "react";
import { STATUS_BADGE_CLASSES, statusLabel, type ActivityStatus } from "@/lib/constants";
import { cn } from "@/lib/utils";

export function Badge({
  className,
  ...props
}: React.HTMLAttributes<HTMLSpanElement>) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold",
        className,
      )}
      {...props}
    />
  );
}

/**
 * 対応状況バッジ。
 * 色だけに頼らず、必ず日本語ラベルを表示する。
 */
export function StatusBadge({ status, className }: { status: string; className?: string }) {
  const key = status as ActivityStatus;
  return (
    <Badge
      className={cn(STATUS_BADGE_CLASSES[key] ?? "bg-slate-100 text-slate-700 border-slate-300", className)}
    >
      {statusLabel(status)}
    </Badge>
  );
}

/** 下書き / 登録済みの区別 */
export function DraftBadge({ isDraft }: { isDraft: boolean }) {
  return isDraft ? (
    <Badge className="border-amber-300 bg-amber-50 text-amber-800">下書き</Badge>
  ) : (
    <Badge className="border-brand-200 bg-brand-50 text-brand-700">登録済み</Badge>
  );
}
