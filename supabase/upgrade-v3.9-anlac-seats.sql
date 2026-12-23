begin;
-- A seat is a temporary lease held by one approved account, not a proof of HNNCC attendance.
create table if not exists public.hnn_anlac_seats_v39(
 user_id uuid primary key references public.hnn_anlac_residents_v34(user_id) on delete cascade,
 session_id uuid not null,
 seat integer not null unique check(seat between 1 and 10000),
 expires_at timestamptz not null
);
create index if not exists hnn_anlac_seats_v39_expiry_idx on public.hnn_anlac_seats_v39(expires_at);
alter table public.hnn_anlac_seats_v39 enable row level security;
revoke all on public.hnn_anlac_seats_v39 from public,anon,authenticated;
create or replace function public.hnn_anlac_capacity_v39(p_count integer,p_high integer) returns integer
 language sql immutable set search_path=public,pg_temp as $$
 select case when greatest(p_count,p_high)<=10 then 10 when greatest(p_count,p_high)<=50 then 50 when greatest(p_count,p_high)<=100 then 100 when greatest(p_count,p_high)<=200 then 200 else least(10000,ceil(greatest(p_count,p_high)/100.0)::integer*100) end
 $$;
create or replace function public.hnn_anlac_hall_v39(p_actor uuid,p_session uuid,p_action text,p_seat integer default null)
returns jsonb language plpgsql security definer set search_path=public,pg_temp as $$
declare cfg jsonb; mine integer; sid uuid; total integer; high integer; capacity integer; seats jsonb; stamp timestamptz;
begin
 if p_session is null or p_action is null or p_action not in ('join','poll','select','leave') then raise exception 'AL39_INVALID';end if;
 -- Serialize allocation so concurrent arrivals cannot select the same cushion.
 perform pg_advisory_xact_lock(39390001);
 stamp:=clock_timestamp();
 delete from public.hnn_anlac_seats_v39 s where s.expires_at<=stamp or not exists(select 1 from public.hnn_anlac_residents_v34 r where r.user_id=s.user_id and r.status='approved');
 if p_action='leave' then
  delete from public.hnn_anlac_seats_v39 where user_id=p_actor and session_id=p_session;
  return jsonb_build_object('ok',true);
 end if;
 select data into cfg from public.hnn_anlac_config_v34 where id=1;
 if cfg is null or coalesce(cfg->'google_login','false'::jsonb)<>'true'::jsonb or coalesce(cfg#>'{features,hall}','true'::jsonb)<>'true'::jsonb then raise exception 'AL39_FORBIDDEN';end if;
 if not exists(select 1 from public.hnn_anlac_residents_v34 r join auth.users u on u.id=r.user_id where r.user_id=p_actor and r.status='approved' and u.email_confirmed_at is not null and (u.raw_app_meta_data->>'provider'='google' or coalesce(u.raw_app_meta_data->'providers','[]') ? 'google')) then raise exception 'AL39_FORBIDDEN';end if;
 select seat,session_id into mine,sid from public.hnn_anlac_seats_v39 where user_id=p_actor;
 if p_action='join' then
  if mine is null then
   select n into mine from generate_series(1,10000) as gs(n) where not exists(select 1 from public.hnn_anlac_seats_v39 s where s.seat=n) order by n limit 1;
   if mine is null then raise exception 'AL39_FULL';end if;
  end if;
  insert into public.hnn_anlac_seats_v39(user_id,session_id,seat,expires_at) values(p_actor,p_session,mine,stamp+interval '75 seconds')
  on conflict(user_id) do update set session_id=excluded.session_id,expires_at=excluded.expires_at;
 else
  if mine is null or sid is distinct from p_session then raise exception 'AL39_EXPIRED';end if;
  if p_action='select' then
   select count(*)::integer,coalesce(max(seat),0) into total,high from public.hnn_anlac_seats_v39;
   capacity:=public.hnn_anlac_capacity_v39(total,high);
   if p_seat is null or p_seat<1 or p_seat>capacity then raise exception 'AL39_INVALID';end if;
   if exists(select 1 from public.hnn_anlac_seats_v39 where seat=p_seat and user_id<>p_actor) then raise exception 'AL39_TAKEN';end if;
   mine:=p_seat;
  end if;
  update public.hnn_anlac_seats_v39 set seat=mine,expires_at=stamp+interval '75 seconds' where user_id=p_actor and session_id=p_session;
 end if;
 select count(*)::integer,coalesce(max(seat),0),coalesce(jsonb_agg(seat order by seat),'[]'::jsonb) into total,high,seats from public.hnn_anlac_seats_v39;
 return jsonb_build_object('seat',mine,'count',total,'capacity',public.hnn_anlac_capacity_v39(total,high),'occupied',seats,'lease_seconds',75);
end $$;
revoke all on function public.hnn_anlac_hall_v39(uuid,uuid,text,integer) from public,anon,authenticated;
grant execute on function public.hnn_anlac_hall_v39(uuid,uuid,text,integer) to service_role;
notify pgrst,'reload schema';
commit;
