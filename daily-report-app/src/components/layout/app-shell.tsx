"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { LogOut, Menu, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { ADMIN_NAV, USER_NAV, type NavItem } from "@/components/layout/nav-items";

function isActive(pathname: string, item: NavItem): boolean {
  if (item.exact) return pathname === item.href;
  return pathname === item.href || pathname.startsWith(`${item.href}/`);
}

function NavLinks({
  items,
  pathname,
  onNavigate,
}: {
  items: NavItem[];
  pathname: string;
  onNavigate?: () => void;
}) {
  return (
    <nav className="space-y-1" aria-label="メインメニュー">
      {items.map((item) => {
        const active = isActive(pathname, item);
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex items-center gap-3 rounded-xl px-3.5 py-3 text-[15px] font-medium transition-colors",
              active
                ? "bg-brand-50 text-brand-700"
                : "text-slate-600 hover:bg-slate-100 hover:text-slate-900",
            )}
          >
            <item.icon className="size-5 shrink-0" aria-hidden="true" />
            <span>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}

function SignOutButton({ onSignOut }: { onSignOut: () => Promise<void> }) {
  return (
    <form action={onSignOut}>
      <button
        type="submit"
        className="flex w-full items-center gap-3 rounded-xl px-3.5 py-3 text-[15px] font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900"
      >
        <LogOut className="size-5 shrink-0" aria-hidden="true" />
        <span>ログアウト</span>
      </button>
    </form>
  );
}

function Brand({ admin }: { admin: boolean }) {
  return (
    <div className="flex items-center gap-2.5">
      <span
        className={cn(
          "flex size-9 shrink-0 items-center justify-center rounded-xl text-white",
          admin ? "bg-slate-800" : "bg-brand-600",
        )}
        aria-hidden="true"
      >
        日
      </span>
      <span className="flex flex-col leading-tight">
        <span className="text-[15px] font-bold text-slate-900">業務日報管理</span>
        {admin ? (
          <span className="text-xs font-bold text-slate-500">管理者モード</span>
        ) : null}
      </span>
    </div>
  );
}

export function AppShell({
  variant,
  displayName,
  email,
  onSignOut,
  children,
}: {
  variant: "user" | "admin";
  displayName: string;
  email: string;
  onSignOut: () => Promise<void>;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [open, setOpen] = React.useState(false);
  const admin = variant === "admin";
  const items = admin ? ADMIN_NAV : USER_NAV;

  const sidebarBody = (onNavigate?: () => void) => (
    <div className="flex h-full flex-col">
      <div className="px-4 py-5">
        <Brand admin={admin} />
      </div>
      <div className="flex-1 overflow-y-auto px-3">
        <NavLinks items={items} pathname={pathname} onNavigate={onNavigate} />
      </div>
      <div className="border-t border-line px-3 py-3">
        <div className="mb-1 px-3.5 py-2">
          <p className="truncate text-sm font-semibold text-slate-800">{displayName}</p>
          <p className="truncate text-xs text-slate-500">{email}</p>
        </div>
        <SignOutButton onSignOut={onSignOut} />
      </div>
    </div>
  );

  return (
    <div className="min-h-dvh bg-surface">
      {/* パソコン向けサイドメニュー */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 border-r border-line bg-white lg:block">
        {sidebarBody()}
      </aside>

      {/* スマートフォン向けヘッダー */}
      <header
        className={cn(
          "sticky top-0 z-20 flex h-16 items-center justify-between border-b border-line bg-white px-4 lg:hidden",
        )}
      >
        <Brand admin={admin} />
        <DialogPrimitive.Root open={open} onOpenChange={setOpen}>
          <DialogPrimitive.Trigger
            className="flex size-11 items-center justify-center rounded-xl text-slate-600 transition-colors hover:bg-slate-100"
            aria-label="メニューを開く"
          >
            <Menu className="size-6" aria-hidden="true" />
          </DialogPrimitive.Trigger>
          <DialogPrimitive.Portal>
            <DialogPrimitive.Overlay className="fixed inset-0 z-40 bg-slate-900/40 data-[state=open]:animate-in data-[state=open]:fade-in-0" />
            <DialogPrimitive.Content className="fixed inset-y-0 left-0 z-50 w-[280px] max-w-[85vw] bg-white shadow-xl duration-200 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=open]:slide-in-from-left data-[state=closed]:slide-out-to-left">
              <DialogPrimitive.Title className="sr-only">メインメニュー</DialogPrimitive.Title>
              <DialogPrimitive.Description className="sr-only">
                画面の移動とログアウトができます。
              </DialogPrimitive.Description>
              <DialogPrimitive.Close
                className="absolute right-3 top-4 flex size-10 items-center justify-center rounded-xl text-slate-500 transition-colors hover:bg-slate-100"
                aria-label="メニューを閉じる"
              >
                <X className="size-5" aria-hidden="true" />
              </DialogPrimitive.Close>
              {sidebarBody(() => setOpen(false))}
            </DialogPrimitive.Content>
          </DialogPrimitive.Portal>
        </DialogPrimitive.Root>
      </header>

      <div className="lg:pl-64">
        {/* パソコン表示時のページ上部バー */}
        <div className="hidden h-16 items-center justify-between border-b border-line bg-white px-8 lg:flex">
          <p className="text-sm text-slate-500">
            {admin ? "管理者向け画面" : "担当者向け画面"}
          </p>
          <div className="flex items-center gap-3">
            {admin ? (
              <span className="rounded-full bg-slate-800 px-3 py-1 text-xs font-bold text-white">
                管理者
              </span>
            ) : null}
            <span className="text-sm font-semibold text-slate-700">{displayName} さん</span>
          </div>
        </div>
        <main className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">{children}</main>
      </div>
    </div>
  );
}
