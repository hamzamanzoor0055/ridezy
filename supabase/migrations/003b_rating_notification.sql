-- ============================================================================
--  Migration 003b — Notify Driver on New Rating
--
--  Idempotent (safe to re-run). Adds an AFTER INSERT trigger on public.ratings
--  that calls public.notify() to alert the driver whenever a passenger submits
--  a rating, linking directly to /profile.
-- ============================================================================

create or replace function public.trg_notify_new_rating()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_reviewer_name text;
  v_pickup_area   text;
  v_university    text;
  v_comment       text;
  v_route         text;
  v_message       text;
begin
  -- Guard against self-notification if ever possible.
  if new.driver_id is null or new.driver_id = new.reviewer_id then
    return new;
  end if;

  select coalesce(nullif(trim(p.full_name), ''), 'A passenger')
    into v_reviewer_name
    from public.profiles p
   where p.id = new.reviewer_id;

  select r.pickup_area, r.university
    into v_pickup_area, v_university
    from public.rides r
   where r.id = new.ride_id;

  v_route := case
    when v_pickup_area is not null and v_university is not null
      then format(' for %s → %s', v_pickup_area, v_university)
    else ''
  end;

  v_comment := trim(coalesce(new.comment, ''));
  if char_length(v_comment) > 80 then
    v_comment := left(v_comment, 77) || '...';
  end if;

  v_message := case
    when v_comment <> ''
      then format('%s gave you %s/5%s: "%s"', coalesce(v_reviewer_name, 'A passenger'), new.score, v_route, v_comment)
    else
      format('%s gave you a %s-star rating%s.', coalesce(v_reviewer_name, 'A passenger'), new.score, v_route)
  end;

  perform public.notify(
    new.driver_id,
    'new_rating',
    format('New %s-Star Rating', new.score),
    v_message,
    '/profile'
  );

  return new;
end;
$$;

revoke execute on function public.trg_notify_new_rating() from public, anon, authenticated;

drop trigger if exists ratings_notify_insert_trg on public.ratings;
create trigger ratings_notify_insert_trg
  after insert on public.ratings
  for each row execute function public.trg_notify_new_rating();

notify pgrst, 'reload schema';
