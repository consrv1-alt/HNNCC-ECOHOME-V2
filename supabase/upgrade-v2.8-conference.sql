begin;
create table if not exists public.hnn_conference_v28(
 id uuid primary key default gen_random_uuid(), title text not null, kind text not null check(kind in ('annual','first','extraordinary')),
 format text not null check(format in ('direct','online','hybrid')), opens_at timestamptz not null, closes_at timestamptz not null check(closes_at>opens_at),
 meeting_at timestamptz not null, venue text not null default '', invitation text not null, invitation_url text not null default '', meeting_url text not null default '',
 threshold numeric not null check(threshold>0 and threshold<=100), threshold_basis text not null, legal_basis text not null default '',
 official_units integer not null check(official_units>0), official_area numeric not null check(official_area>0),
 state text not null default 'draft' check(state in ('draft','published','closed')), created_by uuid not null, created_at timestamptz not null default now(), published_at timestamptz, closed_at timestamptz
);
create unique index if not exists hnn_conference_one_active_v28 on public.hnn_conference_v28 ((1)) where state='published';
create table if not exists public.hnn_conference_roster_v28(
 conference_id uuid references public.hnn_conference_v28(id), room text not null, owner text not null, area numeric not null, weight numeric not null, primary key(conference_id,room)
);
create table if not exists public.hnn_checkins_v28(
 conference_id uuid not null, room text not null, receipt uuid not null unique default gen_random_uuid(), participant text not null,
 capacity text not null check(capacity in ('owner','authorized','lawful_user')), mode text not null check(mode in ('direct','online')),
 state text not null default 'pending' check(state in ('pending','confirmed','rejected')), submitted_at timestamptz not null default now(),
 reviewed_at timestamptz, reviewed_by uuid, evidence text, primary key(conference_id,room),
 foreign key(conference_id,room) references public.hnn_conference_roster_v28(conference_id,room)
);
create table if not exists public.hnn_conference_events_v28(
 id bigint generated always as identity primary key, conference_id uuid not null references public.hnn_conference_v28(id), room text, actor text not null, event text not null, detail text, at timestamptz not null default now()
);
create table if not exists public.hnn_folders_v28(id uuid primary key default gen_random_uuid(),name text not null,created_at timestamptz not null default now());
create table if not exists public.hnn_documents_v28(
 id uuid primary key default gen_random_uuid(),folder_id uuid not null references public.hnn_folders_v28(id),title text not null,description text not null default '',kind text not null check(kind in ('link','file')),
 url text not null default '',file_path text not null default '',published boolean not null default false,created_at timestamptz not null default now()
);
create table if not exists public.hnn_notices_v28(
 id uuid primary key default gen_random_uuid(),title text not null,body text not null,link text not null default '',published boolean not null default false,created_at timestamptz not null default now()
);
alter table public.hnn_notices_v28 add column if not exists attachment_id uuid references public.hnn_documents_v28(id);
do $$ declare t text; begin foreach t in array array['hnn_conference_v28','hnn_conference_roster_v28','hnn_checkins_v28','hnn_conference_events_v28','hnn_folders_v28','hnn_documents_v28','hnn_notices_v28'] loop
 execute format('alter table public.%I enable row level security',t);
 execute format('revoke all on public.%I from public,anon,authenticated',t);
 execute format('grant select,insert,update,delete on public.%I to service_role',t);
end loop; end $$;
grant usage,select on sequence public.hnn_conference_events_v28_id_seq to service_role;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values('hnn-library-v28','hnn-library-v28',false,3145728,array['application/pdf','image/jpeg','image/png','image/webp']) on conflict(id) do update set public=false,file_size_limit=excluded.file_size_limit,allowed_mime_types=excluded.allowed_mime_types;

create or replace function public.hnn_conference_rpc_v28(p_action text,p_actor uuid,p_data jsonb) returns jsonb language plpgsql set search_path=public,pg_temp as $$
declare s hnn_conference_v28%rowtype; c hnn_checkins_v28%rowtype; rr hnn_residents%rowtype; sid uuid; rn text; n int; a numeric; stats jsonb; doc hnn_documents_v28%rowtype; result jsonb; st text;
begin
 if p_action='public' then
  select * into s from hnn_conference_v28 where state in ('published','closed') order by published_at desc limit 1;
  return jsonb_build_object('session',case when s.id is null then null else to_jsonb(s)-'meeting_url'-'created_by' end,'serverNow',now(),
   'folders',coalesce((select jsonb_agg(jsonb_build_object('id',f.id,'name',f.name,'documents',(select coalesce(jsonb_agg(to_jsonb(d)-'file_path'-'url' order by d.created_at desc),'[]'::jsonb) from hnn_documents_v28 d where d.folder_id=f.id and d.published)) order by f.name) from hnn_folders_v28 f where exists(select 1 from hnn_documents_v28 d where d.folder_id=f.id and d.published)),'[]'::jsonb),
   'notices',coalesce((select jsonb_agg((to_jsonb(x)-'attachment_id')||jsonb_build_object('attachment_id',case when exists(select 1 from hnn_documents_v28 d where d.id=x.attachment_id and d.published) then x.attachment_id else null end) order by x.created_at desc) from hnn_notices_v28 x where x.published),'[]'::jsonb));
 end if;
 if p_action='doc_open' then
  select * into doc from hnn_documents_v28 where id=(p_data->>'id')::uuid and published;
  if not found then raise exception 'V28_NOT_FOUND';end if;return jsonb_build_object('kind',doc.kind,'url',doc.url,'path',doc.file_path);
 end if;
 if p_action='checkin' then
  sid:=(p_data->>'sessionId')::uuid; rn:=p_data->>'room';
  select * into s from hnn_conference_v28 where id=sid for share;
  if not found or s.state<>'published' then raise exception 'V28_CLOSED';end if;
  select * into rr from hnn_residents where room=rn and active and code_hash=p_data->>'hash' for share;
  if not found or not exists(select 1 from hnn_conference_roster_v28 where conference_id=sid and room=rn) then raise exception 'V28_VERIFY';end if;
  select * into c from hnn_checkins_v28 where conference_id=sid and room=rn;
  if found then return jsonb_build_object('receipt',c.receipt,'state',c.state,'duplicate',true,'meetingUrl',case when c.state<>'rejected' and c.mode='online' then s.meeting_url else '' end);end if;
  if now()<s.opens_at or now()>=s.closes_at then raise exception 'V28_CLOSED';end if;
  if (s.format='direct' and p_data->>'mode'<>'direct') or (s.format='online' and p_data->>'mode'<>'online') then raise exception 'V28_INVALID';end if;
  insert into hnn_checkins_v28(conference_id,room,participant,capacity,mode) values(sid,rn,p_data->>'participant',p_data->>'capacity',p_data->>'mode') on conflict do nothing returning * into c;
  if not found then select * into c from hnn_checkins_v28 where conference_id=sid and room=rn;return jsonb_build_object('receipt',c.receipt,'state',c.state,'duplicate',true,'meetingUrl',case when c.state<>'rejected' and c.mode='online' then s.meeting_url else '' end);end if;
  insert into hnn_conference_events_v28(conference_id,room,actor,event) values(sid,rn,'resident','checkin_submitted');
  return jsonb_build_object('receipt',c.receipt,'state',c.state,'duplicate',false,'meetingUrl',case when c.mode='online' then s.meeting_url else '' end);
 end if;
 if not exists(select 1 from hnn_admins where user_id=p_actor and role='super') then raise exception 'V28_FORBIDDEN';end if;
 if p_action='dashboard' then
  return jsonb_build_object('sessions',coalesce((select jsonb_agg(to_jsonb(x) order by x.created_at desc) from hnn_conference_v28 x),'[]'::jsonb),'folders',coalesce((select jsonb_agg(to_jsonb(x) order by x.name) from hnn_folders_v28 x),'[]'::jsonb),'documents',coalesce((select jsonb_agg(to_jsonb(x) order by x.created_at desc) from hnn_documents_v28 x),'[]'::jsonb),'notices',coalesce((select jsonb_agg(to_jsonb(x) order by x.created_at desc) from hnn_notices_v28 x),'[]'::jsonb),'activeUnits',(select count(*) from hnn_residents where active),'activeArea',(select coalesce(sum(area),0) from hnn_residents where active));
 end if;
 if p_action='session_save' then
  sid:=nullif(p_data->>'id','')::uuid;
  if sid is not null then select * into s from hnn_conference_v28 where id=sid for update;if not found or s.state<>'draft' then raise exception 'V28_LOCKED';end if;
  update hnn_conference_v28 set title=p_data->>'title',kind=p_data->>'kind',format=p_data->>'format',opens_at=(p_data->>'opensAt')::timestamptz,closes_at=(p_data->>'closesAt')::timestamptz,meeting_at=(p_data->>'meetingAt')::timestamptz,venue=p_data->>'venue',invitation=p_data->>'invitation',invitation_url=p_data->>'invitationUrl',meeting_url=p_data->>'meetingUrl',threshold=(p_data->>'threshold')::numeric,threshold_basis=p_data->>'thresholdBasis',legal_basis=p_data->>'legalBasis',official_units=(p_data->>'officialUnits')::integer,official_area=(p_data->>'officialArea')::numeric where id=sid returning * into s;
  else insert into hnn_conference_v28(title,kind,format,opens_at,closes_at,meeting_at,venue,invitation,invitation_url,meeting_url,threshold,threshold_basis,legal_basis,official_units,official_area,created_by) values(p_data->>'title',p_data->>'kind',p_data->>'format',(p_data->>'opensAt')::timestamptz,(p_data->>'closesAt')::timestamptz,(p_data->>'meetingAt')::timestamptz,p_data->>'venue',p_data->>'invitation',p_data->>'invitationUrl',p_data->>'meetingUrl',(p_data->>'threshold')::numeric,p_data->>'thresholdBasis',p_data->>'legalBasis',(p_data->>'officialUnits')::integer,(p_data->>'officialArea')::numeric,p_actor) returning * into s;end if;
  insert into hnn_conference_events_v28(conference_id,actor,event) values(s.id,p_actor::text,'draft_saved');
  return to_jsonb(s);
 end if;
 if p_action in ('publish','close','session_report','review') then
  sid:=(p_data->>'id')::uuid; select * into s from hnn_conference_v28 where id=sid for update;if not found then raise exception 'V28_NOT_FOUND';end if;
  if p_action='publish' then
   if s.state<>'draft' or s.closes_at<=now() then raise exception 'V28_LOCKED';end if;
   if exists(select 1 from hnn_conference_v28 where state='published') then raise exception 'V28_ACTIVE';end if;
   insert into hnn_conference_roster_v28(conference_id,room,owner,area,weight) select sid,room,owner,area,weight from hnn_residents where active;
   select count(*),coalesce(sum(area),0) into n,a from hnn_conference_roster_v28 where conference_id=sid;
   if n=0 or n>s.official_units or a>s.official_area then raise exception 'V28_DENOMINATOR';end if;
   update hnn_conference_v28 set state='published',published_at=now() where id=sid;
   insert into hnn_conference_events_v28(conference_id,actor,event,detail) values(sid,p_actor::text,'published','roster frozen');
   return jsonb_build_object('ok',true);
  elsif p_action='close' then
   if s.state<>'published' then raise exception 'V28_LOCKED';end if;
   update hnn_conference_v28 set state='closed',closed_at=now() where id=sid;
   insert into hnn_conference_events_v28(conference_id,actor,event) values(sid,p_actor::text,'closed');return jsonb_build_object('ok',true);
  elsif p_action='review' then
   rn:=p_data->>'room';st:=p_data->>'state';
   select * into c from hnn_checkins_v28 where conference_id=sid and room=rn for update;
   if not found or c.state<>'pending' or st not in ('confirmed','rejected') then raise exception 'V28_REVIEW';end if;
   update hnn_checkins_v28 set state=st,reviewed_at=now(),reviewed_by=p_actor,evidence=p_data->>'evidence' where conference_id=sid and room=rn;
   insert into hnn_conference_events_v28(conference_id,room,actor,event,detail) values(sid,rn,p_actor::text,'checkin_'||st,p_data->>'evidence');return jsonb_build_object('ok',true);
  else
   select jsonb_build_object('roster',(select count(*) from hnn_conference_roster_v28 where conference_id=sid),'confirmed',count(*) filter(where ci.state='confirmed'),'pending',count(*) filter(where ci.state='pending'),'rejected',count(*) filter(where ci.state='rejected'),'direct',count(*) filter(where ci.state='confirmed' and ci.mode='direct'),'online',count(*) filter(where ci.state='confirmed' and ci.mode='online'),'area',coalesce(sum(r.area) filter(where ci.state='confirmed'),0),'weight',coalesce(sum(r.weight) filter(where ci.state='confirmed'),0)) into stats from hnn_checkins_v28 ci join hnn_conference_roster_v28 r using(conference_id,room) where ci.conference_id=sid;
   return jsonb_build_object('session',to_jsonb(s),'stats',stats,'rows',coalesce((select jsonb_agg((to_jsonb(ci)-'conference_id')||jsonb_build_object('owner',r.owner,'area',r.area,'weight',r.weight) order by ci.submitted_at) from hnn_checkins_v28 ci join hnn_conference_roster_v28 r using(conference_id,room) where ci.conference_id=sid),'[]'::jsonb),'roster',coalesce((select jsonb_agg(to_jsonb(rrr) order by rrr.room) from hnn_conference_roster_v28 rrr where rrr.conference_id=sid),'[]'::jsonb),'events',coalesce((select jsonb_agg(to_jsonb(x) order by x.id) from hnn_conference_events_v28 x where x.conference_id=sid),'[]'::jsonb));
  end if;
 end if;
 if p_action='folder_save' then
  sid:=nullif(p_data->>'id','')::uuid;
  if sid is null then insert into hnn_folders_v28(name) values(p_data->>'name');else update hnn_folders_v28 set name=p_data->>'name' where id=sid;end if;
 elsif p_action='document_save' then
  sid:=nullif(p_data->>'id','')::uuid;
  if sid is null then insert into hnn_documents_v28(folder_id,title,description,kind,url,file_path,published) values((p_data->>'folderId')::uuid,p_data->>'title',p_data->>'description',p_data->>'kind',p_data->>'url',p_data->>'filePath',(p_data->>'published')::boolean) returning id into sid;
  else update hnn_documents_v28 set folder_id=(p_data->>'folderId')::uuid,title=p_data->>'title',description=p_data->>'description',kind=p_data->>'kind',url=p_data->>'url',file_path=p_data->>'filePath',published=(p_data->>'published')::boolean where id=sid;end if;
 elsif p_action='notice_save' then
  sid:=nullif(p_data->>'id','')::uuid;
  if sid is null then insert into hnn_notices_v28(title,body,link,published,attachment_id) values(p_data->>'title',p_data->>'body',p_data->>'link',(p_data->>'published')::boolean,nullif(p_data->>'attachmentId','')::uuid) returning id into sid;
  else update hnn_notices_v28 set title=p_data->>'title',body=p_data->>'body',link=p_data->>'link',published=(p_data->>'published')::boolean,attachment_id=nullif(p_data->>'attachmentId','')::uuid where id=sid;end if;
 elsif p_action='doc_admin_open' then
  select * into doc from hnn_documents_v28 where id=(p_data->>'id')::uuid;if not found then raise exception 'V28_NOT_FOUND';end if;return jsonb_build_object('kind',doc.kind,'url',doc.url,'path',doc.file_path);
 else raise exception 'V28_INVALID';end if;
 insert into hnn_audit(actor,action) values(p_actor::text,'v28_'||p_action);
 return jsonb_build_object('ok',true,'id',sid);
end $$;
revoke all on function public.hnn_conference_rpc_v28(text,uuid,jsonb) from public,anon,authenticated;
grant execute on function public.hnn_conference_rpc_v28(text,uuid,jsonb) to service_role;
notify pgrst,'reload schema';
commit;
