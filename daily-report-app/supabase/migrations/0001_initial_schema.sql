-- =============================================================================
-- 業務日報管理アプリ / 初期スキーマ
-- 実行順: 0001 -> 0002 -> 0003 -> 0004
-- =============================================================================

create extension if not exists "pgcrypto";
create extension if not exists "pg_trgm";

-- -----------------------------------------------------------------------------
-- profiles : 担当者・管理者のプロフィール（auth.users と 1:1）
-- -----------------------------------------------------------------------------
create table if not exists public.profiles (
  id            uuid primary key references auth.users (id) on delete cascade,
  email         text not null,
  display_name  text not null default '',
  role          text not null default 'user' check (role in ('user', 'admin')),
  is_active     boolean not null default true,
  last_login_at timestamptz,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  constraint profiles_display_name_length check (char_length(display_name) <= 100),
  constraint profiles_email_length check (char_length(email) <= 255)
);

create unique index if not exists profiles_email_unique_idx on public.profiles (lower(email));
create index if not exists profiles_role_idx on public.profiles (role);
create index if not exists profiles_is_active_idx on public.profiles (is_active);

comment on table public.profiles is '担当者アカウント。role は user / admin の 2 種類。';

-- -----------------------------------------------------------------------------
-- contact_name_options : 氏名候補（担当者ごとの専用マスタ）
-- -----------------------------------------------------------------------------
create table if not exists public.contact_name_options (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references public.profiles (id) on delete restrict,
  name       text not null,
  sort_order integer not null default 0,
  is_active  boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint contact_name_options_name_length
    check (char_length(btrim(name)) between 1 and 100)
);

-- 同一担当者内での重複を DB レベルでも防止する（大文字小文字・前後空白は無視）
create unique index if not exists contact_name_options_user_name_unique_idx
  on public.contact_name_options (user_id, lower(btrim(name)));
create index if not exists contact_name_options_user_idx
  on public.contact_name_options (user_id, is_active, sort_order);

-- -----------------------------------------------------------------------------
-- project_name_options : 案件名候補（担当者ごとの専用マスタ）
-- -----------------------------------------------------------------------------
create table if not exists public.project_name_options (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references public.profiles (id) on delete restrict,
  name       text not null,
  sort_order integer not null default 0,
  is_active  boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint project_name_options_name_length
    check (char_length(btrim(name)) between 1 and 100)
);

create unique index if not exists project_name_options_user_name_unique_idx
  on public.project_name_options (user_id, lower(btrim(name)));
create index if not exists project_name_options_user_idx
  on public.project_name_options (user_id, is_active, sort_order);

-- -----------------------------------------------------------------------------
-- activity_records : 活動記録
-- -----------------------------------------------------------------------------
create table if not exists public.activity_records (
  id                            uuid primary key default gen_random_uuid(),
  user_id                       uuid not null references public.profiles (id) on delete restrict,
  contact_name_id               uuid references public.contact_name_options (id) on delete restrict,
  project_name_id               uuid references public.project_name_options (id) on delete restrict,
  -- 検索・並び替え・出力を高速に行うための非正規化カラム（トリガーで自動同期）
  contact_name_text             text not null default '',
  project_name_text             text not null default '',
  last_contact                  text not null default '',
  next_action                   text not null default '',
  next_action_due_date          date,
  expected_order_date           date,
  expected_order_date_precision text not null default 'unknown'
    check (expected_order_date_precision in ('year', 'month', 'day', 'unknown')),
  status                        text not null default 'not_started'
    check (status in ('not_started', 'in_progress', 'waiting_customer',
                      'internal_review', 'completed', 'on_hold', 'lost')),
  memo                          text not null default '',
  is_draft                      boolean not null default false,
  is_deleted                    boolean not null default false,
  created_at                    timestamptz not null default now(),
  updated_at                    timestamptz not null default now(),
  deleted_at                    timestamptz,

  constraint activity_records_text_length check (
    char_length(last_contact) <= 2000
    and char_length(next_action) <= 2000
    and char_length(memo) <= 4000
  ),
  -- 受注予定時期: 「未定」のときは日付を持たない / それ以外は日付必須
  constraint activity_records_expected_order_precision check (
    (expected_order_date_precision = 'unknown' and expected_order_date is null)
    or (expected_order_date_precision <> 'unknown' and expected_order_date is not null)
  ),
  -- 正式登録（下書きでない）データは必須項目が揃っていること
  constraint activity_records_required_when_submitted check (
    is_draft
    or (contact_name_id is not null
        and project_name_id is not null
        and char_length(btrim(last_contact)) > 0)
  ),
  constraint activity_records_deleted_at check (
    (is_deleted and deleted_at is not null) or (not is_deleted and deleted_at is null)
  )
);

create index if not exists activity_records_user_idx
  on public.activity_records (user_id, is_deleted, created_at desc);
create index if not exists activity_records_updated_idx
  on public.activity_records (updated_at desc);
create index if not exists activity_records_status_idx on public.activity_records (status);
create index if not exists activity_records_due_idx on public.activity_records (next_action_due_date);
create index if not exists activity_records_expected_idx on public.activity_records (expected_order_date);
create index if not exists activity_records_contact_idx on public.activity_records (contact_name_id);
create index if not exists activity_records_project_idx on public.activity_records (project_name_id);
create index if not exists activity_records_draft_idx on public.activity_records (is_draft);
create index if not exists activity_records_project_text_idx
  on public.activity_records (project_name_text);
-- フリーワード検索用（部分一致を高速化）
create index if not exists activity_records_search_idx on public.activity_records
  using gin (
    (coalesce(contact_name_text, '') || ' ' || coalesce(project_name_text, '') || ' ' ||
     coalesce(last_contact, '') || ' ' || coalesce(next_action, '') || ' ' || coalesce(memo, ''))
    gin_trgm_ops
  );

comment on table public.activity_records is '活動記録。削除は論理削除（is_deleted）で行う。';

-- -----------------------------------------------------------------------------
-- activity_record_histories : 活動記録の変更履歴
-- -----------------------------------------------------------------------------
create table if not exists public.activity_record_histories (
  id                 uuid primary key default gen_random_uuid(),
  activity_record_id uuid not null references public.activity_records (id) on delete cascade,
  changed_by         uuid references public.profiles (id) on delete set null,
  action_type        text not null check (action_type in ('create', 'update', 'delete', 'restore')),
  before_data        jsonb,
  after_data         jsonb,
  created_at         timestamptz not null default now()
);

create index if not exists activity_record_histories_record_idx
  on public.activity_record_histories (activity_record_id, created_at desc);
create index if not exists activity_record_histories_changed_by_idx
  on public.activity_record_histories (changed_by);

-- -----------------------------------------------------------------------------
-- audit_logs : 操作履歴
-- -----------------------------------------------------------------------------
create table if not exists public.audit_logs (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid references public.profiles (id) on delete set null,
  action      text not null,
  target_type text,
  target_id   text,
  metadata    jsonb,
  created_at  timestamptz not null default now(),
  constraint audit_logs_action_length check (char_length(action) <= 100)
);

create index if not exists audit_logs_created_idx on public.audit_logs (created_at desc);
create index if not exists audit_logs_user_idx on public.audit_logs (user_id, created_at desc);
create index if not exists audit_logs_action_idx on public.audit_logs (action);

-- -----------------------------------------------------------------------------
-- app_settings : システム設定（管理者のみ変更可）
-- -----------------------------------------------------------------------------
create table if not exists public.app_settings (
  key        text primary key,
  value      jsonb not null,
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles (id) on delete set null
);

insert into public.app_settings (key, value)
values
  ('admin_can_edit_records', 'false'::jsonb),
  ('trash_retention_days', '30'::jsonb)
on conflict (key) do nothing;

comment on column public.app_settings.value is
  'admin_can_edit_records: 管理者が一般担当者の活動記録を編集できるか（初期値 false = 閲覧のみ）';
