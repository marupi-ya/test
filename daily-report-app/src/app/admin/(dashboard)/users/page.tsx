import type { Metadata } from "next";
import { PageHeader } from "@/components/ui/misc";
import { UserManager, type AdminUserRow } from "@/components/admin/user-manager";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "担当者管理" };
export const dynamic = "force-dynamic";

export default async function AdminUsersPage() {
  const { userId } = await requireAdmin();

  const supabase = await createClient();
  const { data } = await supabase
    .from("user_activity_stats")
    .select("user_id,display_name,email,role,is_active,last_login_at,record_count")
    .order("is_active", { ascending: false })
    .order("display_name", { ascending: true });

  const users: AdminUserRow[] = (data ?? []).map((row) => ({
    id: String(row.user_id),
    display_name: String(row.display_name ?? ""),
    email: String(row.email ?? ""),
    role: String(row.role ?? "user"),
    is_active: Boolean(row.is_active),
    last_login_at: row.last_login_at ? String(row.last_login_at) : null,
    record_count: Number(row.record_count ?? 0),
  }));

  return (
    <>
      <PageHeader
        title="担当者管理"
        description="担当者アカウントの作成・編集・利用停止ができます。アカウントを利用停止しても、登録済みの活動記録は残ります。"
      />
      <UserManager users={users} currentUserId={userId} />
    </>
  );
}
