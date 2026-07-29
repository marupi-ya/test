-- =============================================================================
-- 関数とトリガー
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 権限判定ヘルパー
-- -----------------------------------------------------------------------------

/** service_role キー、または DB への直接接続（SQL Editor / psql）かどうか */
create or replace function public.is_privileged_connection()
returns boolean
language sql
stable
as $$
  select nullif(current_setting('request.jwt.claims', true), '') is null
      or coalesce(
           (nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'role'),
           ''
         ) = 'service_role';
$$;

/** ログイン中のユーザーが有効な管理者かどうか（RLS から参照するため security definer） */
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.profiles p
    where p.id = auth.uid()
      and p.role = 'admin'
      and p.is_active
  );
$$;

/** ログイン中のユーザーが利用可能（利用停止でない）かどうか */
create or replace function public.is_active_user()
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.profiles p
    where p.id = auth.uid()
      and p.is_active
  );
$$;

/** 管理者が一般担当者の活動記録を編集できる設定になっているか */
create or replace function public.admin_can_edit_records()
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select coalesce(
    (select (value)::text = 'true' from public.app_settings where key = 'admin_can_edit_records'),
    false
  );
$$;

-- -----------------------------------------------------------------------------
-- updated_at の自動更新
-- -----------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists set_updated_at on public.profiles;
create trigger set_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();

drop trigger if exists set_updated_at on public.contact_name_options;
create trigger set_updated_at before update on public.contact_name_options
  for each row execute function public.set_updated_at();

drop trigger if exists set_updated_at on public.project_name_options;
create trigger set_updated_at before update on public.project_name_options
  for each row execute function public.set_updated_at();

drop trigger if exists set_updated_at on public.activity_records;
create trigger set_updated_at before update on public.activity_records
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- auth.users 作成時に profiles を自動作成する
-- role はクライアントから渡された値を信用せず、必ず 'user' で作成する。
-- 管理者への昇格は service_role もしくは SQL からのみ可能（README 参照）。
-- -----------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  insert into public.profiles (id, email, display_name, role, is_active)
  values (
    new.id,
    new.email,
    coalesce(nullif(btrim(new.raw_user_meta_data ->> 'display_name'), ''), split_part(new.email, '@', 1)),
    'user',
    true
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

/** メールアドレス変更を profiles にも反映する */
create or replace function public.handle_user_email_update()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if new.email is distinct from old.email then
    update public.profiles set email = new.email where id = new.id;
  end if;
  return new;
end;
$$;

drop trigger if exists on_auth_user_email_updated on auth.users;
create trigger on_auth_user_email_updated
  after update of email on auth.users
  for each row execute function public.handle_user_email_update();

-- -----------------------------------------------------------------------------
-- 権限昇格の防止
-- role / is_active は本人やクライアントからは変更できない。
-- -----------------------------------------------------------------------------
create or replace function public.prevent_profile_privilege_escalation()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if (new.role is distinct from old.role) or (new.is_active is distinct from old.is_active) then
    if not (public.is_privileged_connection() or public.is_admin()) then
      raise exception '権限の変更は許可されていません。'
        using errcode = '42501';
    end if;
  end if;

  -- id の付け替えは常に禁止
  if new.id is distinct from old.id then
    raise exception 'ユーザー ID は変更できません。' using errcode = '42501';
  end if;

  return new;
end;
$$;

drop trigger if exists prevent_privilege_escalation on public.profiles;
create trigger prevent_privilege_escalation before update on public.profiles
  for each row execute function public.prevent_profile_privilege_escalation();

-- -----------------------------------------------------------------------------
-- 活動記録の所有者を勝手に付け替えられないようにする
-- -----------------------------------------------------------------------------
create or replace function public.prevent_activity_owner_change()
returns trigger
language plpgsql
as $$
begin
  if new.user_id is distinct from old.user_id then
    raise exception '活動記録の担当者は変更できません。' using errcode = '42501';
  end if;
  return new;
end;
$$;

drop trigger if exists prevent_owner_change on public.activity_records;
create trigger prevent_owner_change before update on public.activity_records
  for each row execute function public.prevent_activity_owner_change();

-- -----------------------------------------------------------------------------
-- 氏名候補 / 案件名候補は自分のものしか活動記録に紐付けられない
-- -----------------------------------------------------------------------------
create or replace function public.validate_activity_options()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  owner_id uuid;
begin
  if new.contact_name_id is not null then
    select user_id into owner_id from public.contact_name_options where id = new.contact_name_id;
    if owner_id is null or owner_id <> new.user_id then
      raise exception '他の担当者の氏名候補は使用できません。' using errcode = '42501';
    end if;
  end if;

  if new.project_name_id is not null then
    select user_id into owner_id from public.project_name_options where id = new.project_name_id;
    if owner_id is null or owner_id <> new.user_id then
      raise exception '他の担当者の案件名候補は使用できません。' using errcode = '42501';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists validate_options on public.activity_records;
create trigger validate_options before insert or update on public.activity_records
  for each row execute function public.validate_activity_options();

-- -----------------------------------------------------------------------------
-- 氏名 / 案件名のテキストを活動記録へ同期する（検索・並び替え・出力用）
-- -----------------------------------------------------------------------------
create or replace function public.sync_activity_name_text()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  new.contact_name_text := coalesce(
    (select btrim(name) from public.contact_name_options where id = new.contact_name_id), '');
  new.project_name_text := coalesce(
    (select btrim(name) from public.project_name_options where id = new.project_name_id), '');
  return new;
end;
$$;

drop trigger if exists sync_name_text on public.activity_records;
create trigger sync_name_text before insert or update on public.activity_records
  for each row execute function public.sync_activity_name_text();

/** 候補の名称変更を、その候補を使っている活動記録へ反映する */
create or replace function public.propagate_option_rename()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if btrim(new.name) is distinct from btrim(old.name) then
    if tg_table_name = 'contact_name_options' then
      update public.activity_records
         set contact_name_text = btrim(new.name)
       where contact_name_id = new.id;
    else
      update public.activity_records
         set project_name_text = btrim(new.name)
       where project_name_id = new.id;
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists propagate_rename on public.contact_name_options;
create trigger propagate_rename after update on public.contact_name_options
  for each row execute function public.propagate_option_rename();

drop trigger if exists propagate_rename on public.project_name_options;
create trigger propagate_rename after update on public.project_name_options
  for each row execute function public.propagate_option_rename();

-- -----------------------------------------------------------------------------
-- 活動記録の変更履歴を自動記録する
-- -----------------------------------------------------------------------------
create or replace function public.log_activity_record_change()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_action text;
  v_actor  uuid := auth.uid();
begin
  if tg_op = 'INSERT' then
    insert into public.activity_record_histories (activity_record_id, changed_by, action_type, before_data, after_data)
    values (new.id, v_actor, 'create', null, to_jsonb(new));
    return new;
  end if;

  if tg_op = 'UPDATE' then
    if new.is_deleted and not old.is_deleted then
      v_action := 'delete';
    elsif old.is_deleted and not new.is_deleted then
      v_action := 'restore';
    else
      v_action := 'update';
    end if;

    -- 名称同期や updated_at だけの変更は履歴に残さない
    if (to_jsonb(new) - 'updated_at' - 'contact_name_text' - 'project_name_text')
       is distinct from
       (to_jsonb(old) - 'updated_at' - 'contact_name_text' - 'project_name_text') then
      insert into public.activity_record_histories (activity_record_id, changed_by, action_type, before_data, after_data)
      values (new.id, v_actor, v_action, to_jsonb(old), to_jsonb(new));
    end if;
    return new;
  end if;

  return null;
end;
$$;

drop trigger if exists log_activity_change on public.activity_records;
create trigger log_activity_change after insert or update on public.activity_records
  for each row execute function public.log_activity_record_change();

-- -----------------------------------------------------------------------------
-- 担当者別の集計ビュー（security_invoker = true なので RLS がそのまま効く）
-- -----------------------------------------------------------------------------
drop view if exists public.user_activity_stats;
create view public.user_activity_stats
with (security_invoker = true) as
select
  p.id                                   as user_id,
  p.display_name,
  p.email,
  p.role,
  p.is_active,
  p.last_login_at,
  count(r.id) filter (where r.is_deleted = false)                     as record_count,
  count(r.id) filter (where r.is_deleted = false and r.is_draft)      as draft_count,
  count(r.id) filter (
    where r.is_deleted = false
      and r.created_at >= date_trunc('month', (now() at time zone 'Asia/Tokyo')) at time zone 'Asia/Tokyo'
  )                                                                   as month_count,
  count(r.id) filter (
    where r.is_deleted = false
      and r.is_draft = false
      and r.next_action_due_date is not null
      and r.next_action_due_date < (now() at time zone 'Asia/Tokyo')::date
      and r.status not in ('completed', 'lost')
  )                                                                   as overdue_count,
  max(r.updated_at)                                                   as last_record_updated_at
from public.profiles p
left join public.activity_records r on r.user_id = p.id
group by p.id, p.display_name, p.email, p.role, p.is_active, p.last_login_at;

comment on view public.user_activity_stats is '担当者別の活動記録集計。RLS を継承するため一般担当者は自分の行のみ参照できる。';
