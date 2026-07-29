-- =============================================================================
-- Row Level Security (RLS)
-- 一般担当者は自分のデータのみ、管理者は全データを参照できる。
-- role の判定は DB 側の関数（public.is_admin()）で行い、クライアントの申告は信用しない。
-- =============================================================================

alter table public.profiles                  enable row level security;
alter table public.contact_name_options      enable row level security;
alter table public.project_name_options      enable row level security;
alter table public.activity_records          enable row level security;
alter table public.activity_record_histories enable row level security;
alter table public.audit_logs                enable row level security;
alter table public.app_settings              enable row level security;

-- 明示的に強制（テーブル所有者経由の抜け道を塞ぐ）
alter table public.profiles                  force row level security;
alter table public.contact_name_options      force row level security;
alter table public.project_name_options      force row level security;
alter table public.activity_records          force row level security;
alter table public.activity_record_histories force row level security;
alter table public.audit_logs                force row level security;
alter table public.app_settings              force row level security;

-- -----------------------------------------------------------------------------
-- profiles
-- -----------------------------------------------------------------------------
drop policy if exists profiles_select on public.profiles;
create policy profiles_select on public.profiles
  for select to authenticated
  using (id = auth.uid() or public.is_admin());

-- 本人は表示名などを更新できる。role / is_active はトリガーで保護。
drop policy if exists profiles_update_self on public.profiles;
create policy profiles_update_self on public.profiles
  for update to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

drop policy if exists profiles_update_admin on public.profiles;
create policy profiles_update_admin on public.profiles
  for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- INSERT / DELETE のポリシーは作らない。
-- 作成は auth.users のトリガー（security definer）、削除は行わない（利用停止で運用）。

-- -----------------------------------------------------------------------------
-- contact_name_options : 自分の候補のみ操作可能
-- -----------------------------------------------------------------------------
drop policy if exists contact_options_select on public.contact_name_options;
create policy contact_options_select on public.contact_name_options
  for select to authenticated
  using (user_id = auth.uid() or public.is_admin());

drop policy if exists contact_options_insert on public.contact_name_options;
create policy contact_options_insert on public.contact_name_options
  for insert to authenticated
  with check (user_id = auth.uid() and public.is_active_user());

drop policy if exists contact_options_update on public.contact_name_options;
create policy contact_options_update on public.contact_name_options
  for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists contact_options_delete on public.contact_name_options;
create policy contact_options_delete on public.contact_name_options
  for delete to authenticated
  using (user_id = auth.uid());

-- -----------------------------------------------------------------------------
-- project_name_options : 自分の候補のみ操作可能
-- -----------------------------------------------------------------------------
drop policy if exists project_options_select on public.project_name_options;
create policy project_options_select on public.project_name_options
  for select to authenticated
  using (user_id = auth.uid() or public.is_admin());

drop policy if exists project_options_insert on public.project_name_options;
create policy project_options_insert on public.project_name_options
  for insert to authenticated
  with check (user_id = auth.uid() and public.is_active_user());

drop policy if exists project_options_update on public.project_name_options;
create policy project_options_update on public.project_name_options
  for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists project_options_delete on public.project_name_options;
create policy project_options_delete on public.project_name_options
  for delete to authenticated
  using (user_id = auth.uid());

-- -----------------------------------------------------------------------------
-- activity_records
-- -----------------------------------------------------------------------------
drop policy if exists activity_select on public.activity_records;
create policy activity_select on public.activity_records
  for select to authenticated
  using (user_id = auth.uid() or public.is_admin());

drop policy if exists activity_insert on public.activity_records;
create policy activity_insert on public.activity_records
  for insert to authenticated
  with check (user_id = auth.uid() and public.is_active_user());

-- 管理者による編集はシステム設定（admin_can_edit_records）が true のときのみ許可
drop policy if exists activity_update on public.activity_records;
create policy activity_update on public.activity_records
  for update to authenticated
  using (
    (user_id = auth.uid() and public.is_active_user())
    or (public.is_admin() and public.admin_can_edit_records())
  )
  with check (
    (user_id = auth.uid() and public.is_active_user())
    or (public.is_admin() and public.admin_can_edit_records())
  );

-- 物理削除は原則行わない（論理削除を使用）。誤操作時に備え本人のみ許可。
drop policy if exists activity_delete on public.activity_records;
create policy activity_delete on public.activity_records
  for delete to authenticated
  using (user_id = auth.uid());

-- -----------------------------------------------------------------------------
-- activity_record_histories : 参照のみ（書き込みはトリガー経由）
-- -----------------------------------------------------------------------------
drop policy if exists histories_select on public.activity_record_histories;
create policy histories_select on public.activity_record_histories
  for select to authenticated
  using (
    public.is_admin()
    or exists (
      select 1
      from public.activity_records r
      where r.id = activity_record_histories.activity_record_id
        and r.user_id = auth.uid()
    )
  );

-- -----------------------------------------------------------------------------
-- audit_logs : 自分の履歴のみ参照・記録。管理者は全件参照可能。
-- -----------------------------------------------------------------------------
drop policy if exists audit_logs_select on public.audit_logs;
create policy audit_logs_select on public.audit_logs
  for select to authenticated
  using (user_id = auth.uid() or public.is_admin());

drop policy if exists audit_logs_insert on public.audit_logs;
create policy audit_logs_insert on public.audit_logs
  for insert to authenticated
  with check (user_id = auth.uid());

-- -----------------------------------------------------------------------------
-- app_settings : 参照は全ログインユーザー、変更は管理者のみ
-- -----------------------------------------------------------------------------
drop policy if exists app_settings_select on public.app_settings;
create policy app_settings_select on public.app_settings
  for select to authenticated
  using (true);

drop policy if exists app_settings_update on public.app_settings;
create policy app_settings_update on public.app_settings
  for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists app_settings_insert on public.app_settings;
create policy app_settings_insert on public.app_settings
  for insert to authenticated
  with check (public.is_admin());

-- -----------------------------------------------------------------------------
-- 権限（Supabase の既定付与を明示的に上書き）
-- anon には一切公開しない。
-- -----------------------------------------------------------------------------
revoke all on public.profiles, public.contact_name_options, public.project_name_options,
  public.activity_records, public.activity_record_histories, public.audit_logs,
  public.app_settings from anon;
revoke all on public.user_activity_stats from anon;

grant select, update on public.profiles to authenticated;
grant select, insert, update, delete on public.contact_name_options to authenticated;
grant select, insert, update, delete on public.project_name_options to authenticated;
grant select, insert, update, delete on public.activity_records to authenticated;
grant select on public.activity_record_histories to authenticated;
grant select, insert on public.audit_logs to authenticated;
grant select, insert, update on public.app_settings to authenticated;
grant select on public.user_activity_stats to authenticated;
