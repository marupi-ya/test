import { AppShell } from "@/components/layout/app-shell";
import { requireAdmin } from "@/lib/auth";
import { signOutAction } from "@/lib/actions/auth";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  // サーバー側で role = admin を検証する（画面表示のみの判定にしない）
  const { profile } = await requireAdmin();

  return (
    <AppShell
      variant="admin"
      displayName={profile.display_name || profile.email}
      email={profile.email}
      onSignOut={signOutAction}
    >
      {children}
    </AppShell>
  );
}
