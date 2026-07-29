import { AppShell } from "@/components/layout/app-shell";
import { requireUser } from "@/lib/auth";
import { signOutAction } from "@/lib/actions/auth";

export default async function UserLayout({ children }: { children: React.ReactNode }) {
  // サーバー側で毎回認証状態を検証する
  const { profile } = await requireUser();

  return (
    <AppShell
      variant="user"
      displayName={profile.display_name || profile.email}
      email={profile.email}
      onSignOut={signOutAction}
    >
      {children}
    </AppShell>
  );
}
