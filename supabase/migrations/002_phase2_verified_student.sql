-- ============================================================================
--  Migration 002 — Phase 2: Verified Student Badge (+ notifications is_read grant)
--
--  Idempotent (safe to re-run). Covers:
--    - Sync notifications UPDATE grant to is_read (Phase 1 fix).
--    - Add profiles.is_edu_verified boolean not null default false.
--    - Set is_edu_verified in handle_new_user() and on auth.users confirmation
--      trigger (true only when email is confirmed or Google OAuth AND ends in
--      .edu or .edu.pk).
--    - Backfill existing profiles from auth.users.
--    - Grant SELECT (never INSERT/UPDATE) on profiles.is_edu_verified.
-- ============================================================================


-- ----------------------------------------------------------------------------
-- 0. PHASE 1 FOLLOW-UP — notifications.is_read update grant
-- ----------------------------------------------------------------------------

revoke all on table public.notifications from anon, authenticated;
grant select on table public.notifications to authenticated;
grant update (is_read) on table public.notifications to authenticated;


-- ----------------------------------------------------------------------------
-- 1. ADD profiles.is_edu_verified
-- ----------------------------------------------------------------------------

alter table public.profiles
  add column if not exists is_edu_verified boolean not null default false;


-- ----------------------------------------------------------------------------
-- 2. SET is_edu_verified ON SIGN-UP & EMAIL CONFIRMATION
-- ----------------------------------------------------------------------------

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_verified boolean;
begin
  v_verified := (
    (new.email_confirmed_at is not null or coalesce(new.raw_app_meta_data ->> 'provider', '') = 'google')
    and coalesce(new.email, '') ~* '\.edu(\.pk)?$'
  );

  insert into public.profiles (id, full_name, email, whatsapp_number, city, university, avatar_url, is_edu_verified)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name', ''),
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data ->> 'whatsapp_number', ''),
    coalesce(new.raw_user_meta_data ->> 'city', ''),
    coalesce(new.raw_user_meta_data ->> 'university', ''),
    new.raw_user_meta_data ->> 'avatar_url',
    v_verified
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

revoke execute on function public.handle_new_user() from public, anon, authenticated;

create or replace function public.handle_user_email_confirmed()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_verified boolean;
begin
  v_verified := (
    (new.email_confirmed_at is not null or coalesce(new.raw_app_meta_data ->> 'provider', '') = 'google')
    and coalesce(new.email, '') ~* '\.edu(\.pk)?$'
  );

  update public.profiles
     set email = coalesce(new.email, ''),
         is_edu_verified = v_verified
   where id = new.id;

  return new;
end;
$$;

revoke execute on function public.handle_user_email_confirmed() from public, anon, authenticated;

drop trigger if exists on_auth_user_email_confirmed on auth.users;
create trigger on_auth_user_email_confirmed
  after update of email_confirmed_at, email on auth.users
  for each row execute function public.handle_user_email_confirmed();


-- ----------------------------------------------------------------------------
-- 3. BACKFILL EXISTING PROFILES FROM auth.users
-- ----------------------------------------------------------------------------

update public.profiles p
   set is_edu_verified = (
     (u.email_confirmed_at is not null or coalesce(u.raw_app_meta_data ->> 'provider', '') = 'google')
     and coalesce(u.email, '') ~* '\.edu(\.pk)?$'
   )
  from auth.users u
 where u.id = p.id;


-- ----------------------------------------------------------------------------
-- 4. GRANT SELECT (NOT INSERT/UPDATE) ON profiles.is_edu_verified
-- ----------------------------------------------------------------------------

grant select (id, full_name, city, university, vehicle_model, vehicle_color, vehicle_plate, avatar_url, is_edu_verified, created_at)
  on table public.profiles to authenticated;

notify pgrst, 'reload schema';
