-- =============================================================================
-- 管理者用ヘルパー
-- =============================================================================

/**
 * 指定したメールアドレスの担当者を管理者に昇格させる。
 * service_role キー、または Supabase の SQL Editor / psql からのみ実行できる。
 *
 *   select public.promote_to_admin('admin@example.com');
 */
create or replace function public.promote_to_admin(target_email text)
returns public.profiles
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  updated public.profiles;
begin
  if not public.is_privileged_connection() then
    raise exception 'この操作は管理コンソールからのみ実行できます。' using errcode = '42501';
  end if;

  update public.profiles
     set role = 'admin', is_active = true
   where lower(email) = lower(btrim(target_email))
  returning * into updated;

  if updated.id is null then
    raise exception '指定されたメールアドレスの担当者が見つかりません: %', target_email;
  end if;

  return updated;
end;
$$;

revoke all on function public.promote_to_admin(text) from public, anon, authenticated;

/**
 * 論理削除から一定期間を過ぎた活動記録を物理削除する（任意運用）。
 * Supabase の Scheduled Function / cron から呼び出すことを想定。
 */
create or replace function public.purge_deleted_activity_records()
returns integer
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  retention_days integer;
  removed integer;
begin
  if not public.is_privileged_connection() then
    raise exception 'この操作は管理コンソールからのみ実行できます。' using errcode = '42501';
  end if;

  select coalesce((value)::text::integer, 30) into retention_days
    from public.app_settings where key = 'trash_retention_days';

  with deleted as (
    delete from public.activity_records
     where is_deleted
       and deleted_at < now() - make_interval(days => coalesce(retention_days, 30))
    returning 1
  )
  select count(*) into removed from deleted;

  return removed;
end;
$$;

revoke all on function public.purge_deleted_activity_records() from public, anon, authenticated;
