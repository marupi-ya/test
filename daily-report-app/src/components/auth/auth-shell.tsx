import * as React from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";

export function AuthShell({
  title,
  description,
  children,
  footer,
  admin = false,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  admin?: boolean;
}) {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-surface px-5 py-10">
      <div className="w-full max-w-md">
        <Link href="/" className="mb-6 flex items-center justify-center gap-2 text-lg font-bold text-slate-900">
          <span
            className={cn(
              "flex size-9 items-center justify-center rounded-xl text-white",
              admin ? "bg-slate-800" : "bg-brand-600",
            )}
            aria-hidden="true"
          >
            日
          </span>
          業務日報管理
        </Link>

        <div className="rounded-2xl border border-line bg-white p-6 shadow-[0_2px_10px_rgba(15,23,42,0.06)] sm:p-8">
          {admin ? (
            <p className="mb-3 inline-flex items-center gap-1.5 rounded-full bg-slate-800 px-3 py-1 text-xs font-bold text-white">
              管理者
            </p>
          ) : null}
          <h1 className="text-xl font-bold text-slate-900">{title}</h1>
          {description ? <p className="mt-1.5 text-sm text-slate-600">{description}</p> : null}
          <div className="mt-6">{children}</div>
        </div>

        {footer ? <div className="mt-5 text-center text-sm text-slate-600">{footer}</div> : null}
      </div>
    </main>
  );
}
