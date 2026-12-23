begin;
-- An Lac V4.0: Real-time presence for up to 50 random approved Google players per zone.
create table if not exists public.hnn_anlac_presence_v40(
 user_id uuid primary key references public.hnn_anlac_residents_v34(user_id) on delete cascade,
 display_name text not null default 'Cư dân An Lạc',
 avatar text not null default '👨',
 x double precision not null default 505,
 y double precision not null default 770,
 face text not null default 'front',
 flip integer not null default 1,
 pose text not null default '',
 zone text not null default 'map',
 seat integer,
 updated_at timestamptz not null default now()
);
create index if not exists hnn_anlac_presence_v40_zone_idx
 on public.hnn_anlac_presence_v40(zone, updated_at desc);
alter table public.hnn_anlac_presence_v40 enable row level security;
revoke all on public.hnn_anlac_presence_v40 from public, anon, authenticated;

create or replace function public.hnn_anlac_presence_v40(
 p_actor uuid,
 p_action text,
 p_data jsonb default '{}'::jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
 v_now timestamptz := clock_timestamp();
 v_zone text := case when p_data->>'zone' = 'hall' then 'hall' else 'map' end;
 v_name text;
 v_avatar text;
 v_x double precision;
 v_y double precision;
 v_face text;
 v_flip integer;
 v_pose text;
 v_seat integer;
 v_bucket text;
 v_total integer;
 v_players jsonb;
begin
 if p_action is null or p_action not in ('sync', 'leave') then
  raise exception 'AL40_INVALID';
 end if;

 delete from public.hnn_anlac_presence_v40 where updated_at < v_now - interval '60 seconds';

 if p_action = 'leave' then
  delete from public.hnn_anlac_presence_v40 where user_id = p_actor;
  return jsonb_build_object('ok', true);
 end if;

 if not exists(
  select 1
  from public.hnn_anlac_residents_v34 r
  join auth.users u on u.id = r.user_id
  where r.user_id = p_actor
    and r.status = 'approved'
    and u.email_confirmed_at is not null
    and (u.raw_app_meta_data->>'provider' = 'google'
         or coalesce(u.raw_app_meta_data->'providers', '[]') ? 'google')
 ) then
  raise exception 'AL40_FORBIDDEN';
 end if;

 v_name := left(coalesce(nullif(trim(p_data->>'name'), ''), 'Cư dân An Lạc'), 30);
 v_avatar := case when (p_data->>'avatar') in ('👨','👩','👦','👧','👴','👵')
                  then p_data->>'avatar' else '👨' end;
 v_x := greatest(0, least(1672, coalesce((p_data->>'x')::double precision, 505)));
 v_y := greatest(0, least(941, coalesce((p_data->>'y')::double precision, 770)));
 v_face := case when (p_data->>'face') in ('front','back','side')
                then p_data->>'face' else 'front' end;
 v_flip := case when coalesce((p_data->>'flip')::integer, 1) < 0 then -1 else 1 end;
 v_pose := left(coalesce(p_data->>'pose', ''), 16);
 v_seat := case when (p_data->>'seat') ~ '^[0-9]+$'
                then greatest(1, least(10000, (p_data->>'seat')::integer)) else null end;

 insert into public.hnn_anlac_presence_v40(
  user_id, display_name, avatar, x, y, face, flip, pose, zone, seat, updated_at
 ) values (
  p_actor, v_name, v_avatar, v_x, v_y, v_face, v_flip, v_pose, v_zone, v_seat, v_now
 )
 on conflict (user_id) do update set
  display_name = excluded.display_name,
  avatar = excluded.avatar,
  x = excluded.x,
  y = excluded.y,
  face = excluded.face,
  flip = excluded.flip,
  pose = excluded.pose,
  zone = excluded.zone,
  seat = excluded.seat,
  updated_at = excluded.updated_at;

 select count(*)::integer into v_total
 from public.hnn_anlac_presence_v40
 where zone = v_zone and updated_at >= v_now - interval '45 seconds';

 -- Deterministic per-minute random sample of up to 50 other real players
 v_bucket := to_char(date_trunc('minute', v_now), 'YYYYMMDDHH24MI');
 select coalesce(jsonb_agg(row_to_json(t)), '[]'::jsonb) into v_players
 from (
  select user_id as id, display_name as name, avatar, x, y, face, flip, pose, seat
  from public.hnn_anlac_presence_v40
  where zone = v_zone
    and user_id <> p_actor
    and updated_at >= v_now - interval '45 seconds'
  order by md5(user_id::text || v_bucket)
  limit 50
 ) t;

 return jsonb_build_object(
  'ok', true,
  'total_online', v_total,
  'players', v_players
 );
end $$;

revoke all on function public.hnn_anlac_presence_v40(uuid, text, jsonb) from public, anon, authenticated;
grant execute on function public.hnn_anlac_presence_v40(uuid, text, jsonb) to service_role;
notify pgrst, 'reload schema';
commit;
