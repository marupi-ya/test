import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

/**
 * RLS（データ分離）の結合テスト。
 *
 * 実行には実際の Supabase プロジェクトが必要です。
 *   NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY / SUPABASE_SERVICE_ROLE_KEY
 * が設定されていない場合はスキップされます。
 *
 *   npm run test:integration
 */
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const enabled = Boolean(url && anonKey && serviceKey);

const suffix = Date.now();
const USER_A = { email: `rls-a-${suffix}@example.com`, password: "test-password-123" };
const USER_B = { email: `rls-b-${suffix}@example.com`, password: "test-password-123" };
const ADMIN = { email: `rls-admin-${suffix}@example.com`, password: "test-password-123" };
const INACTIVE = { email: `rls-off-${suffix}@example.com`, password: "test-password-123" };

let admin: SupabaseClient;
const ids: Record<string, string> = {};
let recordAId = "";
let contactAId = "";

async function signIn(credentials: { email: string; password: string }) {
  const client = createClient(url!, anonKey!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { error } = await client.auth.signInWithPassword(credentials);
  return { client, error };
}

async function createAccount(credentials: { email: string; password: string }) {
  const { data, error } = await admin.auth.admin.createUser({
    email: credentials.email,
    password: credentials.password,
    email_confirm: true,
    user_metadata: { display_name: credentials.email },
  });
  if (error) throw error;
  return data.user!.id;
}

describe.skipIf(!enabled)("RLS によるデータ分離", () => {
  beforeAll(async () => {
    admin = createClient(url!, serviceKey!, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    ids.a = await createAccount(USER_A);
    ids.b = await createAccount(USER_B);
    ids.admin = await createAccount(ADMIN);
    ids.inactive = await createAccount(INACTIVE);

    await admin.from("profiles").update({ role: "admin" }).eq("id", ids.admin);
    await admin.from("profiles").update({ is_active: false }).eq("id", ids.inactive);

    const { data: contact } = await admin
      .from("contact_name_options")
      .insert({ user_id: ids.a, name: `顧客A-${suffix}` })
      .select("id")
      .single();
    contactAId = contact!.id;

    const { data: project } = await admin
      .from("project_name_options")
      .insert({ user_id: ids.a, name: `案件A-${suffix}` })
      .select("id")
      .single();

    const { data: record } = await admin
      .from("activity_records")
      .insert({
        user_id: ids.a,
        contact_name_id: contactAId,
        project_name_id: project!.id,
        last_contact: "テスト用の記録",
        status: "in_progress",
      })
      .select("id")
      .single();
    recordAId = record!.id;
  }, 60_000);

  afterAll(async () => {
    if (!enabled) return;
    await admin.from("activity_records").delete().eq("user_id", ids.a);
    await admin.from("contact_name_options").delete().eq("user_id", ids.a);
    await admin.from("project_name_options").delete().eq("user_id", ids.a);
    for (const id of Object.values(ids)) {
      await admin.auth.admin.deleteUser(id).catch(() => undefined);
    }
  }, 60_000);

  it("未ログインでは活動記録を取得できない", async () => {
    const anon = createClient(url!, anonKey!, { auth: { persistSession: false } });
    const { data } = await anon.from("activity_records").select("id");
    expect(data ?? []).toHaveLength(0);
  });

  it("一般担当者は自分の活動記録だけを閲覧できる", async () => {
    const { client } = await signIn(USER_A);
    const { data } = await client.from("activity_records").select("id,user_id");
    expect(data?.every((row) => row.user_id === ids.a)).toBe(true);
    expect(data?.some((row) => row.id === recordAId)).toBe(true);
  });

  it("一般担当者は他人の活動記録を閲覧できない", async () => {
    const { client } = await signIn(USER_B);
    const { data } = await client.from("activity_records").select("id").eq("id", recordAId);
    expect(data ?? []).toHaveLength(0);
  });

  it("一般担当者は他人の活動記録を編集できない", async () => {
    const { client } = await signIn(USER_B);
    const { data } = await client
      .from("activity_records")
      .update({ memo: "改ざん" })
      .eq("id", recordAId)
      .select("id");
    expect(data ?? []).toHaveLength(0);

    const { data: after } = await admin
      .from("activity_records")
      .select("memo")
      .eq("id", recordAId)
      .single();
    expect(after?.memo).not.toBe("改ざん");
  });

  it("一般担当者は他人のプルダウン候補を閲覧できない", async () => {
    const { client } = await signIn(USER_B);
    const { data } = await client.from("contact_name_options").select("id").eq("id", contactAId);
    expect(data ?? []).toHaveLength(0);
  });

  it("一般担当者は他人名義の活動記録を登録できない", async () => {
    const { client } = await signIn(USER_B);
    const { error } = await client
      .from("activity_records")
      .insert({ user_id: ids.a, last_contact: "なりすまし", status: "not_started", is_draft: true });
    expect(error).toBeTruthy();
  });

  it("一般担当者は自分を管理者に昇格できない", async () => {
    const { client } = await signIn(USER_B);
    const { error } = await client.from("profiles").update({ role: "admin" }).eq("id", ids.b);
    expect(error).toBeTruthy();

    const { data } = await admin.from("profiles").select("role").eq("id", ids.b).single();
    expect(data?.role).toBe("user");
  });

  it("管理者は全担当者の活動記録を閲覧できる", async () => {
    const { client } = await signIn(ADMIN);
    const { data } = await client.from("activity_records").select("id").eq("id", recordAId);
    expect(data ?? []).toHaveLength(1);
  });

  it("初期設定では管理者も他人の活動記録を編集できない", async () => {
    await admin.from("app_settings").update({ value: false }).eq("key", "admin_can_edit_records");
    const { client } = await signIn(ADMIN);
    const { data } = await client
      .from("activity_records")
      .update({ memo: "管理者による編集" })
      .eq("id", recordAId)
      .select("id");
    expect(data ?? []).toHaveLength(0);
  });

  it("設定を有効にすると管理者が編集できる", async () => {
    await admin.from("app_settings").update({ value: true }).eq("key", "admin_can_edit_records");
    const { client } = await signIn(ADMIN);
    const { data } = await client
      .from("activity_records")
      .update({ memo: "管理者による編集" })
      .eq("id", recordAId)
      .select("id");
    expect(data ?? []).toHaveLength(1);
    await admin.from("app_settings").update({ value: false }).eq("key", "admin_can_edit_records");
  });

  it("利用停止ユーザーは新しい活動記録を登録できない", async () => {
    const { client, error: signInError } = await signIn(INACTIVE);
    // Supabase Auth のログイン自体は成功するが、アプリ側とデータベース側の両方で拒否される
    expect(signInError).toBeNull();
    const { error } = await client
      .from("activity_records")
      .insert({ user_id: ids.inactive, last_contact: "テスト", status: "not_started", is_draft: true });
    expect(error).toBeTruthy();
  });

  it("活動記録の変更履歴が自動生成される", async () => {
    const { client } = await signIn(USER_A);
    await client.from("activity_records").update({ memo: `更新-${suffix}` }).eq("id", recordAId);
    const { data } = await client
      .from("activity_record_histories")
      .select("action_type")
      .eq("activity_record_id", recordAId);
    expect((data ?? []).length).toBeGreaterThanOrEqual(2);
    expect(data?.some((row) => row.action_type === "create")).toBe(true);
    expect(data?.some((row) => row.action_type === "update")).toBe(true);
  });
});
