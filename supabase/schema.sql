-- Run once in a NEW Supabase project. Re-run is safe for existing seed.
begin;
create table if not exists public.hnn_config (id int primary key check(id=1), data jsonb not null);
insert into public.hnn_config values (1, $seed${
  "meetingTitle": "Hội nghị nhà chung cư Ecohome Nhơn Bình 2026",
  "votingOpen": false,
  "locked": false,
  "endsAt": null,
  "revision": 1,
  "votingItems": [
    {
      "id": "q1",
      "title": "Thông qua Quy chế tổ chức Hội nghị Nhà chung cư thường niên năm 2026.",
      "detail": "",
      "attachmentName": "",
      "attachmentUrl": "",
      "attachmentType": ""
    },
    {
      "id": "q2",
      "title": "Thông qua Báo cáo hoạt động của Ban Quản Trị năm 2025 và kế hoạch năm 2026.",
      "detail": "",
      "attachmentName": "",
      "attachmentUrl": "",
      "attachmentType": ""
    },
    {
      "id": "q3",
      "title": "Thông qua Báo cáo quyết toán thu - chi Quỹ bảo trì & Quỹ quản lý vận hành năm 2025.",
      "detail": "",
      "attachmentName": "",
      "attachmentUrl": "",
      "attachmentType": ""
    },
    {
      "id": "q4",
      "title": "Thông qua Kế hoạch bảo trì, sửa chữa các hạng mục chung tòa nhà năm 2026.",
      "detail": "",
      "attachmentName": "",
      "attachmentUrl": "",
      "attachmentType": ""
    },
    {
      "id": "q5",
      "title": "Thông qua Mức phí quản lý vận hành áp dụng cho năm 2026.",
      "detail": "",
      "attachmentName": "",
      "attachmentUrl": "",
      "attachmentType": ""
    },
    {
      "id": "q6",
      "title": "Thông qua Đánh giá chất lượng và gia hạn/lựa chọn Đơn vị Quản lý Vận hành.",
      "detail": "",
      "attachmentName": "",
      "attachmentUrl": "",
      "attachmentType": ""
    },
    {
      "id": "q7",
      "title": "Thông qua Sửa đổi, bổ sung Nội quy quản lý, sử dụng nhà chung cư.",
      "detail": "",
      "attachmentName": "",
      "attachmentUrl": "",
      "attachmentType": ""
    },
    {
      "id": "q8",
      "title": "Thông qua Phương án quản lý, phân bổ chỗ để xe ô tô và xe máy tại tầng hầm.",
      "detail": "",
      "attachmentName": "",
      "attachmentUrl": "",
      "attachmentType": ""
    },
    {
      "id": "q9",
      "title": "Thông qua Phương án khai thác phần diện tích sử dụng chung tăng nguồn thu cho Quỹ bảo trì.",
      "detail": "",
      "attachmentName": "",
      "attachmentUrl": "",
      "attachmentType": ""
    },
    {
      "id": "q10",
      "title": "Thông qua Mức thù lao và kinh phí hoạt động của Ban Quản Trị năm 2026.",
      "detail": "",
      "attachmentName": "",
      "attachmentUrl": "",
      "attachmentType": ""
    },
    {
      "id": "q11",
      "title": "Thông qua Chủ trương chuẩn bị nhân sự bầu Ban Quản Trị nhiệm kỳ 2027 - 2030.",
      "detail": "",
      "attachmentName": "",
      "attachmentUrl": "",
      "attachmentType": ""
    }
  ],
  "evalCriteria": [
    {
      "id": "crit_1",
      "title": "1. An Ninh, Trật Tự & Kiểm Soát Ra Vào",
      "desc": "Bảo vệ tuần tra 24/7, kiểm soát khách ra vào, quản lý bãi đỗ xe trật tự, an toàn tài sản."
    },
    {
      "id": "crit_2",
      "title": "2. Vệ Sinh Môi Trường & Cảnh Quan",
      "desc": "Sạch sẽ hành lang, sảnh, thang máy, hầm xe, thu gom rác đúng giờ và chăm sóc cây xanh."
    },
    {
      "id": "crit_3",
      "title": "3. Kỹ Thuật, Thang Máy & Hệ Thống PCCC",
      "desc": "Vận hành ổn định điện, nước, thang máy, kiểm tra bảo trì PCCC định kỳ và xử lý sự cố kịp thời."
    },
    {
      "id": "crit_4",
      "title": "4. Thái Độ Phục Vụ & Chăm Sóc Cư Dân",
      "desc": "Nhân viên BQL lịch sự, chuyên nghiệp, tiếp nhận và giải quyết phản ánh nhanh chóng."
    },
    {
      "id": "crit_5",
      "title": "5. Minh Bạch Tài Chính & Phí Quản Lý",
      "desc": "Thông báo thu chi phí quản lý, điện nước rõ ràng, đúng hạn và minh bạch với cư dân."
    },
    {
      "id": "crit_6",
      "title": "6. Phối Hợp BQT & Cộng Đồng Cư Dân",
      "desc": "Thực hiện nghiêm túc nghị quyết Hội nghị, phối hợp tốt với Ban Quản Trị trong các hoạt động chung."
    }
  ],
  "incumbentBQT": [],
  "navConfig": {
    "defaultHome": "home",
    "showVoting": true,
    "showEval": true,
    "showCandidates": true,
    "showQA": true
  },
  "attendance": {
    "attended": 0,
    "totalUnits": 650,
    "pct": 0
  }
}$seed$::jsonb) on conflict do nothing;
create table if not exists public.hnn_admins (user_id uuid primary key references auth.users(id) on delete cascade, role text not null check(role in ('super','bqt','count','monitor')));
create table if not exists public.hnn_residents (room text primary key, owner text not null, area numeric not null check(area>0), weight numeric not null check(weight>0), code_hash text not null, active boolean not null default true);
create table if not exists public.hnn_ballots (room text primary key references public.hnn_residents(room), receipt uuid unique not null default gen_random_uuid(), choices jsonb not null, weight numeric not null, created_at timestamptz not null default now());
create table if not exists public.hnn_evals (room text references public.hnn_residents(room), period text, data jsonb not null, primary key(room,period));
create table if not exists public.hnn_candidates (id uuid primary key default gen_random_uuid(), room text references public.hnn_residents(room), data jsonb not null);
create table if not exists public.hnn_likes (candidate uuid references public.hnn_candidates(id), room text references public.hnn_residents(room), primary key(candidate,room));
create table if not exists public.hnn_qa (id uuid primary key default gen_random_uuid(), room text references public.hnn_residents(room), data jsonb not null);
create table if not exists public.hnn_audit (id bigint generated always as identity primary key, actor text not null, action text not null, created_at timestamptz not null default now());
create table if not exists public.hnn_attempts (key text primary key, since timestamptz not null default now(), n int not null default 1);
do $$ declare t text; begin foreach t in array array['hnn_config','hnn_admins','hnn_residents','hnn_ballots','hnn_evals','hnn_candidates','hnn_likes','hnn_qa','hnn_audit','hnn_attempts'] loop
 execute format('alter table public.%I enable row level security',t);
 execute format('revoke all on public.%I from public, anon, authenticated',t);
 execute format('grant all on public.%I to service_role',t);
end loop; end $$;
-- No policies for browser roles. Only server via service_role.
create or replace function public.hnn_attempt(p_key text) returns boolean language plpgsql set search_path=public as $$
declare k int;
begin
 insert into hnn_attempts(key) values(p_key) on conflict(key) do update set n=case when hnn_attempts.since<now()-interval '15 minutes' then 1 else hnn_attempts.n+1 end, since=case when hnn_attempts.since<now()-interval '15 minutes' then now() else hnn_attempts.since end returning n into k;
 return k<=8;
end $$;

create or replace function public.hnn_action(p_action text,p_role text,p_actor text,p_room text,p_hash text,p_data jsonb) returns jsonb language plpgsql set search_path=public as $$
declare c jsonb; r hnn_residents%rowtype; b hnn_ballots%rowtype; a jsonb; v jsonb; item jsonb; k text; n numeric; total numeric; outdata jsonb; cid uuid;
begin
 -- shared config row lock serializes all writes with opening/closing; no lost ballots.
 select data into c from hnn_config where id=1 for update;
 if p_action='public' then
  return c || jsonb_build_object(
    'votingOpen', (c->>'votingOpen')::boolean and (c->>'endsAt' is null or (c->>'endsAt')::timestamptz>now()),
    'evaluations',coalesce((select jsonb_agg(data-'room'-'owner'-'phone'-'comment') from hnn_evals),'[]'),
    'candidates',coalesce((select jsonb_agg((data-'phone'-'submittedBy')||jsonb_build_object('id',id,'likes',(select count(*) from hnn_likes l where l.candidate=hnn_candidates.id))) from hnn_candidates where data->>'status'='approved'),'[]'),
    'qaList',coalesce((select jsonb_agg((data-'room')||jsonb_build_object('id',id,'room','Ẩn danh')) from hnn_qa where nullif(data->>'reply','') is not null),'[]'));
 end if;
 if p_role='resident' then
  select * into r from hnn_residents where room=p_room and active and code_hash=p_hash;
  if not found then raise exception 'NOT_VERIFIED'; end if;
  if p_action='verify' then
   return jsonb_build_object('room',r.room,'owner',r.owner,'area',r.area,'liked',coalesce((select jsonb_agg(candidate) from hnn_likes where room=r.room),'[]'));
  elsif p_action='vote' then
   select * into b from hnn_ballots where room=r.room;
   if found then return jsonb_build_object('receipt',b.receipt,'createdAt',b.created_at,'duplicate',true); end if;
   if not (c->>'votingOpen')::boolean or (c->>'endsAt' is not null and (c->>'endsAt')::timestamptz<=now()) then raise exception 'VOTING_CLOSED'; end if;
   if p_data->>'revision' is distinct from c->>'revision' then raise exception 'STALE_QUESTIONS'; end if;
   a:=p_data->'choices';
   if jsonb_typeof(a) is distinct from 'object' or jsonb_array_length(c->'votingItems')=0 then raise exception 'INVALID_VOTE'; end if;
   if (select count(*) from jsonb_object_keys(a))<>jsonb_array_length(c->'votingItems') then raise exception 'INVALID_VOTE'; end if;
   for item in select * from jsonb_array_elements(c->'votingItems') loop
    if coalesce(a->>(item->>'id'),'') not in ('agree','disagree','other') then raise exception 'INVALID_VOTE'; end if;
   end loop;
   insert into hnn_ballots(room,choices,weight) values(r.room,a,r.weight) returning * into b;
   return jsonb_build_object('receipt',b.receipt,'createdAt',b.created_at,'duplicate',false);
  elsif p_action='evaluation' then
   a:=p_data->'scores'; total:=0;
   if jsonb_typeof(a) is distinct from 'object' or jsonb_array_length(c->'evalCriteria')=0 then raise exception 'INVALID_EVAL'; end if;
   if (select count(*) from jsonb_object_keys(a))<>jsonb_array_length(c->'evalCriteria') then raise exception 'INVALID_EVAL'; end if;
   for item in select * from jsonb_array_elements(c->'evalCriteria') loop
    k:=a->>(item->>'id'); if k is null or k !~ '^[1-5]$' then raise exception 'INVALID_EVAL'; end if; total:=total+k::numeric;
   end loop;
   v:=jsonb_build_object('room',r.room,'owner',r.owner,'period',p_data->>'period','scores',a,'avg',round(total/jsonb_array_length(c->'evalCriteria'),2),'comment',p_data->>'comment','createdAt',now(),'updatedAt',now());
   insert into hnn_evals values(r.room,p_data->>'period',v) on conflict(room,period) do update set data=excluded.data;
   return v;
  elsif p_action='candidate' then
   v:=p_data||jsonb_build_object('status','pending','submittedBy',r.room,'createdAt',now(),'updatedAt',now());
   insert into hnn_candidates(room,data) values(r.room,v) returning id into cid;
   return jsonb_build_object('id',cid);
  elsif p_action='like' then
   cid:=(p_data->>'id')::uuid;
   if not exists(select 1 from hnn_candidates where id=cid and data->>'status'='approved') then raise exception 'INVALID_CANDIDATE'; end if;
   if (p_data->>'liked')::boolean then insert into hnn_likes values(cid,r.room) on conflict do nothing; else delete from hnn_likes where candidate=cid and room=r.room; end if;
   return jsonb_build_object('ok',true);
  elsif p_action='qa' then
   insert into hnn_qa(room,data) values(r.room,jsonb_build_object('room',r.room,'content',p_data->>'content','reply','','createdAt',now())) returning id into cid;
   return jsonb_build_object('id',cid);
  end if;
  raise exception 'FORBIDDEN';
 end if;
 if p_role is null or p_role not in ('super','bqt','count','monitor') then raise exception 'FORBIDDEN'; end if;
 if p_action in ('summary','backup') then
  if p_action='backup' and p_role<>'super' then raise exception 'FORBIDDEN'; end if;
  outdata:=jsonb_build_object('config',c,'residentCount',(select count(*) from hnn_residents where active),'ballotCount',(select count(*) from hnn_ballots),'eligibleWeight',(select coalesce(sum(weight),0) from hnn_residents where active),'results',(select coalesce(jsonb_agg(jsonb_build_object('id',q->>'id','title',q->>'title','agree',(select count(*) from hnn_ballots where choices->>(q->>'id')='agree'),'disagree',(select count(*) from hnn_ballots where choices->>(q->>'id')='disagree'),'other',(select count(*) from hnn_ballots where choices->>(q->>'id')='other'),'agreeWeight',(select coalesce(sum(weight),0) from hnn_ballots where choices->>(q->>'id')='agree'),'disagreeWeight',(select coalesce(sum(weight),0) from hnn_ballots where choices->>(q->>'id')='disagree'),'otherWeight',(select coalesce(sum(weight),0) from hnn_ballots where choices->>(q->>'id')='other'))),'[]') from jsonb_array_elements(c->'votingItems') q));
  if p_role in ('super','bqt') then outdata:=outdata||jsonb_build_object('residents',coalesce((select jsonb_agg(to_jsonb(x)-'code_hash') from hnn_residents x),'[]'),'candidates',coalesce((select jsonb_agg(data||jsonb_build_object('id',id)) from hnn_candidates),'[]'),'evaluations',coalesce((select jsonb_agg(data) from hnn_evals),'[]'),'qaList',coalesce((select jsonb_agg(data||jsonb_build_object('id',id)) from hnn_qa),'[]')); end if;
  if p_role='super' then outdata:=outdata||jsonb_build_object('audit',coalesce((select jsonb_agg(to_jsonb(x)) from (select * from hnn_audit order by id desc limit 200) x),'[]')); end if;
  if p_action='backup' then outdata:=outdata||jsonb_build_object('schemaVersion',2,'exportedAt',now(),'ballots',coalesce((select jsonb_agg(to_jsonb(x)) from hnn_ballots x),'[]'),'likes',coalesce((select jsonb_agg(to_jsonb(x)) from hnn_likes x),'[]'),'audit',coalesce((select jsonb_agg(to_jsonb(x)) from hnn_audit x),'[]')); insert into hnn_audit(actor,action) values(p_actor,'backup'); end if;
  return outdata;
 end if;
 if p_role not in ('super','bqt') then raise exception 'FORBIDDEN'; end if;
 if p_action='config' then
  if p_data->>'revision' is distinct from c->>'revision' then raise exception 'STALE_CONFIG'; end if;
  if (p_data->>'votingOpen')::boolean and not exists(select 1 from hnn_residents where active) then raise exception 'EMPTY_ROSTER'; end if;
  if (c->>'locked')::boolean and (p_data->'votingItems' is distinct from c->'votingItems' or p_data->>'meetingTitle' is distinct from c->>'meetingTitle') then raise exception 'QUESTIONS_LOCKED'; end if;
  c:=c||p_data||jsonb_build_object('revision',(c->>'revision')::int+1,'locked',(c->>'locked')::boolean or (p_data->>'votingOpen')::boolean);
  update hnn_config set data=c where id=1;
 elsif p_action='resident' then
  if (c->>'locked')::boolean then raise exception 'ROSTER_LOCKED'; end if;
  for item in select * from jsonb_array_elements(p_data) loop
   insert into hnn_residents(room,owner,area,weight,code_hash,active) values(item->>'room',item->>'owner',(item->>'area')::numeric,(item->>'weight')::numeric,item->>'code_hash',(item->>'active')::boolean)
   on conflict(room) do update set owner=excluded.owner,area=excluded.area,weight=excluded.weight,code_hash=excluded.code_hash,active=excluded.active;
  end loop;
 elsif p_action='rotate_code' then
  if p_role<>'super' then raise exception 'FORBIDDEN'; end if;
  update hnn_residents set code_hash=p_data->>'code_hash' where room=p_data->>'room' and active;
  if not found then raise exception 'NOT_VERIFIED'; end if;
 elsif p_action='candidate_status' then
  update hnn_candidates set data=data||jsonb_build_object('status',p_data->>'status','updatedAt',now()) where id=(p_data->>'id')::uuid;
 elsif p_action='qa_reply' then
  update hnn_qa set data=data||jsonb_build_object('reply',p_data->>'reply','updatedAt',now()) where id=(p_data->>'id')::uuid;
 else raise exception 'FORBIDDEN'; end if;
 insert into hnn_audit(actor,action) values(p_actor,p_action);
 return jsonb_build_object('ok',true);
end $$;
revoke all on function public.hnn_action(text,text,text,text,text,jsonb) from public,anon,authenticated;
revoke all on function public.hnn_attempt(text) from public,anon,authenticated;
grant execute on function public.hnn_action(text,text,text,text,text,jsonb) to service_role;
grant execute on function public.hnn_attempt(text) to service_role;
commit;
