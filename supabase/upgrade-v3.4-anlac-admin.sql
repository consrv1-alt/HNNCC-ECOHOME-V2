begin;
create table if not exists public.hnn_anlac_config_v34(id integer primary key check(id=1), revision integer not null default 0, data jsonb not null default '{}'::jsonb);
create table if not exists public.hnn_anlac_residents_v34(user_id uuid primary key references auth.users(id) on delete cascade, email text not null, full_name text not null default '', apartment text not null, status text not null default 'pending' check(status in ('pending','approved','blocked')), created_at timestamptz not null default now());
create table if not exists public.hnn_anlac_audit_v34(id bigint generated always as identity primary key, actor uuid not null, revision integer not null, created_at timestamptz not null default now());
alter table public.hnn_anlac_config_v34 enable row level security;
alter table public.hnn_anlac_residents_v34 enable row level security;
alter table public.hnn_anlac_audit_v34 enable row level security;
revoke all on public.hnn_anlac_config_v34,public.hnn_anlac_residents_v34,public.hnn_anlac_audit_v34 from public,anon,authenticated;
grant select,insert,update on public.hnn_anlac_config_v34,public.hnn_anlac_residents_v34 to service_role;
grant select on public.hnn_anlac_audit_v34 to service_role;
-- Sao chép cấu hình/hoạt động V3.3 chỉ lần đầu. Không xóa bảng cũ.
do $$
declare cfg jsonb:='{}'; acts jsonb:='[]'; first_run boolean;
begin
 select not exists(select 1 from public.hnn_anlac_config_v34 where id=1) into first_run;
 if first_run then
  if to_regclass('public.anlac_settings') is not null then execute 'select coalesce(data,''{}''::jsonb) from public.anlac_settings where id=1' into cfg; end if;
  if to_regclass('public.anlac_activities') is not null then execute 'select coalesce(jsonb_agg(to_jsonb(a)),''[]''::jsonb) from public.anlac_activities a' into acts; end if;
  insert into public.hnn_anlac_config_v34(id,data) values(1,coalesce(cfg,'{}')||jsonb_build_object('activities',acts,'google_login',to_regclass('public.anlac_residents') is not null));
  if to_regclass('public.anlac_residents') is not null then
   execute $q$insert into public.hnn_anlac_residents_v34(user_id,email,full_name,apartment,status)
   select a.user_id,coalesce(a.email,''),coalesce(a.full_name,''),coalesce(a.apartment,''),case when a.status in ('approved','blocked') then a.status else 'pending' end
   from public.anlac_residents a join auth.users u on u.id=a.user_id on conflict do nothing$q$;
  end if;
 end if;
end $$;
create or replace function public.hnn_anlac_save_v34(p_actor uuid,p_revision integer,p_data jsonb) returns jsonb language plpgsql security definer set search_path=public,pg_temp as $$
declare nextrev integer;
begin
 if not exists(select 1 from public.hnn_admins where user_id=p_actor and role='super') then raise exception 'ANLAC_FORBIDDEN';end if;
 if jsonb_typeof(p_data) is distinct from 'object' or octet_length(p_data::text)>150000 then raise exception 'ANLAC_INVALID';end if;
 update public.hnn_anlac_config_v34 set revision=revision+1,data=p_data where id=1 and revision=p_revision returning revision into nextrev;
 if not found then raise exception 'ANLAC_CONFLICT';end if;
 insert into public.hnn_anlac_audit_v34(actor,revision) values(p_actor,nextrev);
 return jsonb_build_object('revision',nextrev,'settings',p_data);
end $$;
revoke all on function public.hnn_anlac_save_v34(uuid,integer,jsonb) from public,anon,authenticated;
grant execute on function public.hnn_anlac_save_v34(uuid,integer,jsonb) to service_role;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values('hnn-anlac-v34','hnn-anlac-v34',true,3145728,array['audio/mpeg','image/png','image/jpeg','image/webp']) on conflict(id) do nothing;
notify pgrst,'reload schema';
commit;
