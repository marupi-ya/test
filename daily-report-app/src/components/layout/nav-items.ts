import {
  Home,
  FilePlus2,
  ListChecks,
  ListTree,
  Download,
  Settings,
  Users,
  ScrollText,
  LayoutDashboard,
  type LucideIcon,
} from "lucide-react";

export type NavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
  /** 完全一致でのみアクティブ扱いにする */
  exact?: boolean;
};

export const USER_NAV: NavItem[] = [
  { href: "/dashboard", label: "ホーム", icon: Home, exact: true },
  { href: "/activities/new", label: "活動記録", icon: FilePlus2 },
  { href: "/activities", label: "活動確認", icon: ListChecks, exact: true },
  { href: "/master-data", label: "プルダウン管理", icon: ListTree },
  { href: "/export", label: "データ出力", icon: Download },
  { href: "/settings", label: "アカウント設定", icon: Settings },
];

export const ADMIN_NAV: NavItem[] = [
  { href: "/admin", label: "管理者ホーム", icon: LayoutDashboard, exact: true },
  { href: "/admin/activities", label: "全活動記録", icon: ListChecks },
  { href: "/admin/users", label: "担当者管理", icon: Users },
  { href: "/admin/export", label: "データ出力", icon: Download },
  { href: "/admin/audit-logs", label: "操作履歴", icon: ScrollText },
  { href: "/admin/settings", label: "システム設定", icon: Settings },
];
