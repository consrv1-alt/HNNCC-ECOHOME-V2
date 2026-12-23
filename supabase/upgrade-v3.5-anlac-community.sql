-- Chạy sau V3.4. Không thay đổi KEY hoặc bảng biểu quyết.
begin;
alter table public.hnn_anlac_residents_v34 add column if not exists nickname text not null default 'Bạn An Lạc';
alter table public.hnn_anlac_residents_v34 add column if not exists avatar text not null default '👨';
alter table public.hnn_anlac_residents_v34 add column if not exists community_id uuid not null default gen_random_uuid();
alter table public.hnn_anlac_residents_v34 add column if not exists last_seen timestamptz;
alter table public.hnn_anlac_residents_v34 add column if not exists last_message_at timestamptz;
alter table public.hnn_anlac_residents_v34 add column if not exists manual_hold boolean not null default false;
create unique index if not exists hnn_anlac_community_id_v35 on public.hnn_anlac_residents_v34(community_id);
create index if not exists hnn_anlac_online_v35 on public.hnn_anlac_residents_v34(last_seen) where status='approved';
create table if not exists public.hnn_anlac_chat_v35(
 id uuid primary key default gen_random_uuid(), user_id uuid not null references public.hnn_anlac_residents_v34(user_id) on delete cascade,
 body text not null check(char_length(body) between 1 and 300),
 created_at timestamptz not null default now(), deleted_at timestamptz, deleted_by uuid
);
create index if not exists hnn_anlac_chat_recent_v35 on public.hnn_anlac_chat_v35(created_at desc);
create index if not exists hnn_anlac_chat_sender_v35 on public.hnn_anlac_chat_v35(user_id,created_at desc);
alter table public.hnn_anlac_chat_v35 enable row level security;
revoke all on public.hnn_anlac_chat_v35 from public,anon,authenticated;
-- Không cho client truy cập trực tiếp hồ sơ hoặc tin nhắn.
-- Chỉ RPC phía máy chủ có quyền thao tác sau khi kiểm tra phiên Google.
create or replace function public.hnn_anlac_community_v35(p_actor uuid,p_action text,p_data jsonb default '{}'::jsonb)
returns jsonb language plpgsql security definer set search_path=public,pg_temp as $$
declare cfg jsonb; r public.hnn_anlac_residents_v34%rowtype; result jsonb; nm text; av text; msg text; mid uuid; mail text;
begin
 select data into cfg from public.hnn_anlac_config_v34 where id=1;
 if cfg is null then raise exception 'AL35_CONFIG'; end if;
 if p_action in ('admin_messages','admin_delete','admin_review') then
  if not exists(select 1 from public.hnn_admins where user_id=p_actor and role='super') then raise exception 'AL35_FORBIDDEN';end if;
  if p_action='admin_review' then
   if p_data->>'status' not in ('approved','blocked','pending') or p_data->>'status' is null then raise exception 'AL35_INVALID';end if;
   update public.hnn_anlac_residents_v34 set status=p_data->>'status',manual_hold=(p_data->>'status'<>'approved'),last_seen=null where user_id=(p_data->>'id')::uuid;
   return jsonb_build_object('ok',found);
  end if;
  if p_action='admin_delete' then
   update public.hnn_anlac_chat_v35 set deleted_at=now(),deleted_by=p_actor where id=(p_data->>'id')::uuid and deleted_at is null;
   return jsonb_build_object('ok',found);
  end if;
  select coalesce(jsonb_agg(to_jsonb(q) order by q.created_at desc),'[]') into result from (
   select m.id,m.body,m.created_at,m.deleted_at,u.nickname,u.avatar,u.user_id,u.status
   from public.hnn_anlac_chat_v35 m join public.hnn_anlac_residents_v34 u on u.user_id=m.user_id
   order by m.created_at desc,m.id desc limit 100
  ) q;return result;
 end if;
 if coalesce(cfg->'google_login','false'::jsonb) <> 'true'::jsonb then raise exception 'AL35_FORBIDDEN';end if;
 -- Xác nhận từ auth.users, không tin email/profile do trình duyệt gửi.
 select email into mail from auth.users where id=p_actor and email_confirmed_at is not null and email is not null and
 (raw_app_meta_data->>'provider'='google' or coalesce(raw_app_meta_data->'providers','[]') ? 'google');
 if mail is null then raise exception 'AL35_FORBIDDEN';end if;
 if p_action='join' then
  if coalesce(cfg->'auto_approve','true'::jsonb)='true'::jsonb then
   insert into public.hnn_anlac_residents_v34(user_id,email,full_name,apartment,status)
   values(p_actor,mail,'','', 'approved') on conflict(user_id) do nothing;
   update public.hnn_anlac_residents_v34 set status='approved' where user_id=p_actor and status='pending' and not manual_hold;
  end if;
  select * into r from public.hnn_anlac_residents_v34 where user_id=p_actor;
  if not found then return jsonb_build_object('status','unregistered');end if;
  return jsonb_build_object('status',r.status,'profile',case when r.status='approved' then jsonb_build_object('name',r.nickname,'avatar',r.avatar,'tag',left(r.community_id::text,8)) else null end);
 end if;
 select * into r from public.hnn_anlac_residents_v34 where user_id=p_actor for update;
 if not found or r.status<>'approved' then raise exception 'AL35_FORBIDDEN';end if;
 if p_action='profile' then
  nm=btrim(coalesce(p_data->>'name',''));av=p_data->>'avatar';
  if char_length(nm) not between 2 and 30 or nm ~ '[[:cntrl:]]' or av is null or av not in ('👨','👩','👦','👧','👴','👵') then raise exception 'AL35_INVALID';end if;
  update public.hnn_anlac_residents_v34 set nickname=nm,avatar=av where user_id=p_actor;
  return jsonb_build_object('name',nm,'avatar',av,'tag',left(r.community_id::text,8));
 end if;
 if coalesce(cfg->'chat_enabled','true'::jsonb)<>'true'::jsonb then raise exception 'AL35_CHAT_OFF';end if;
 if p_action='send' then
  msg=btrim(coalesce(p_data->>'body',''));mid=(p_data->>'id')::uuid;
  if char_length(msg) not between 1 and 300 or msg ~ '[[:cntrl:]]' or mid is null then raise exception 'AL35_INVALID';end if;
  if exists(select 1 from public.hnn_anlac_chat_v35 where id=mid and user_id=p_actor) then return jsonb_build_object('ok',true);end if;
  if r.last_message_at>now()-interval '4 seconds' then raise exception 'AL35_RATE';end if;
  if (select count(*) from public.hnn_anlac_chat_v35 where user_id=p_actor and created_at>now()-interval '1 minute')>=10 then raise exception 'AL35_RATE';end if;
  insert into public.hnn_anlac_chat_v35(id,user_id,body) values(mid,p_actor,msg);
  update public.hnn_anlac_residents_v34 set last_message_at=now(),last_seen=now() where user_id=p_actor;
  return jsonb_build_object('ok',true);
 end if;
 if p_action='poll' then
  update public.hnn_anlac_residents_v34 set last_seen=now() where user_id=p_actor and (last_seen is null or last_seen<now()-interval '15 seconds');
  select coalesce(jsonb_agg(to_jsonb(q) order by q.created_at,q.id),'[]') into result from (
   select m.id,m.body,m.created_at,u.nickname as name,u.avatar,left(u.community_id::text,8) as tag,m.user_id=p_actor as mine
   from public.hnn_anlac_chat_v35 m join public.hnn_anlac_residents_v34 u on u.user_id=m.user_id
   where m.deleted_at is null and u.status='approved' order by m.created_at desc,m.id desc limit 50
  ) q;
  return jsonb_build_object('messages',result,'online',(select count(*) from public.hnn_anlac_residents_v34 where status='approved' and last_seen>now()-interval '45 seconds'),
   'members',(select coalesce(jsonb_agg(to_jsonb(q)),'[]') from (select nickname as name,avatar,left(community_id::text,8) as tag from public.hnn_anlac_residents_v34 where status='approved' and last_seen>now()-interval '45 seconds' order by last_seen desc limit 24) q),
   'profile',jsonb_build_object('name',r.nickname,'avatar',r.avatar,'tag',left(r.community_id::text,8)));
 end if;
 raise exception 'AL35_INVALID';
end $$;
revoke all on function public.hnn_anlac_community_v35(uuid,text,jsonb) from public,anon,authenticated;
grant execute on function public.hnn_anlac_community_v35(uuid,text,jsonb) to service_role;
-- Khởi tạo tùy chọn chỉ khi chưa tồn tại, không ghi đè cài đặt đã lưu.
update public.hnn_anlac_config_v34 set data=jsonb_build_object('auto_approve',true,'chat_enabled',true)||data,revision=revision+1 where id=1 and (not (data ? 'auto_approve') or not (data ? 'chat_enabled'));
notify pgrst,'reload schema';
commit;
