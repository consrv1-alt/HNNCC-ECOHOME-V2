begin;
create table if not exists public.hnn_key_manual_requests_v271 (
 id uuid primary key default gen_random_uuid(),
 room text not null check(room ~ '^[A-Z0-9]{2,30}$'),
 owner_claim text not null check(char_length(owner_claim) between 2 and 120),
 phone_claim text not null check(phone_claim ~ '^0[0-9]{9}$'),
 email_claim text not null check(char_length(email_claim) between 5 and 254),
 state text not null default 'pending' check(state in ('pending','verified','sent','rejected')),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 verified_at timestamptz, verified_by uuid, verification_method text,
 sent_at timestamptz, sent_by uuid, delivery_channel text,
 rejected_at timestamptz, rejected_by uuid,
 consent_at timestamptz not null default now()
);
create table if not exists public.hnn_key_manual_rate_v271 (
 ip_hash text primary key, since timestamptz not null default now(), n integer not null default 1
);
alter table public.hnn_key_manual_requests_v271 enable row level security;
alter table public.hnn_key_manual_rate_v271 enable row level security;
revoke all on public.hnn_key_manual_requests_v271,public.hnn_key_manual_rate_v271 from public,anon,authenticated;
grant select,insert,update,delete on public.hnn_key_manual_requests_v271,public.hnn_key_manual_rate_v271 to service_role;
create index if not exists hnn_key_manual_room_time_v271 on public.hnn_key_manual_requests_v271(room,created_at desc);
create index if not exists hnn_key_manual_state_time_v271 on public.hnn_key_manual_requests_v271(state,created_at desc);
create or replace function public.hnn_key_manual_v271(p_action text,p_actor uuid,p_data jsonb)
returns jsonb language plpgsql set search_path=public,pg_temp as $$
declare r hnn_key_manual_requests_v271%rowtype; n_attempt integer; q text; st text; pg integer; total bigint; result jsonb; counts jsonb;
begin
 if p_action='submit' then
   if coalesce(p_data->>'room','') !~ '^[A-Z0-9]{2,30}$' or coalesce(p_data->>'phone','') !~ '^0[0-9]{9}$'
    or coalesce(length(p_data->>'owner'),0) not between 2 and 120
    or coalesce(length(p_data->>'email'),0) not between 5 and 254
    or coalesce(p_data->>'ip_hash','') !~ '^[a-f0-9]{64}$' then raise exception 'KEY_MANUAL_INVALID'; end if;
   insert into hnn_key_manual_rate_v271(ip_hash) values(p_data->>'ip_hash')
    on conflict(ip_hash) do update set n=case when hnn_key_manual_rate_v271.since<now()-interval '15 minutes' then 1 else hnn_key_manual_rate_v271.n+1 end,
    since=case when hnn_key_manual_rate_v271.since<now()-interval '15 minutes' then now() else hnn_key_manual_rate_v271.since end returning n into n_attempt;
   if n_attempt>60 then return jsonb_build_object('limited',true); end if;
   perform pg_advisory_xact_lock(hashtextextended('manual-key:'||(p_data->>'room'),0));
   -- Double-click/repeated exact submissions are acknowledged without inserting a second pending item.
   if exists(select 1 from hnn_key_manual_requests_v271 where room=p_data->>'room' and phone_claim=p_data->>'phone' and email_claim=p_data->>'email'
    and lower(owner_claim)=lower(p_data->>'owner') and state in ('pending','verified') and created_at>now()-interval '24 hours') then return jsonb_build_object('ok',true); end if;
   if (select count(*) from hnn_key_manual_requests_v271 where room=p_data->>'room' and created_at>now()-interval '1 hour')>=5 then return jsonb_build_object('limited',true);end if;
   insert into hnn_key_manual_requests_v271(room,phone_claim,email_claim,owner_claim) values(p_data->>'room',p_data->>'phone',p_data->>'email',p_data->>'owner');
   return jsonb_build_object('ok',true);
 end if;
 if not exists(select 1 from hnn_admins where user_id=p_actor and role='super') then raise exception 'KEY_MANUAL_FORBIDDEN';end if;
 if p_action='list' then
   q:=lower(left(coalesce(p_data->>'q',''),120)); st:=coalesce(p_data->>'status','all');pg:=greatest(1,least(10000,coalesce((p_data->>'page')::int,1)));
   select jsonb_build_object('pending',count(*) filter(where state='pending'),'verified',count(*) filter(where state='verified'),'sent',count(*) filter(where state='sent'),'rejected',count(*) filter(where state='rejected')) into counts from hnn_key_manual_requests_v271;
   select count(*) into total from hnn_key_manual_requests_v271 x where (st='all' or x.state=st) and (q='' or strpos(lower(concat_ws(' ',x.room,x.owner_claim,x.phone_claim,x.email_claim)),q)>0 or strpos(lower(x.room),regexp_replace(q,'[ .-]','','g'))>0);
   select coalesce(jsonb_agg(to_jsonb(z) order by z.created_at desc,z.id),'[]'::jsonb) into result from
   (select x.*,s.owner registry_owner,s.active registry_active from hnn_key_manual_requests_v271 x left join hnn_residents s on s.room=x.room
     where (st='all' or x.state=st) and (q='' or strpos(lower(concat_ws(' ',x.room,x.owner_claim,x.phone_claim,x.email_claim)),q)>0 or strpos(lower(x.room),regexp_replace(q,'[ .-]','','g'))>0)
     order by x.created_at desc,x.id limit 100 offset ((pg-1)*100)) z;
   return jsonb_build_object('rows',result,'total',total,'counts',counts);
 end if;
 if p_action<>'update' then raise exception 'KEY_MANUAL_INVALID';end if;
 select * into r from hnn_key_manual_requests_v271 where id=(p_data->>'id')::uuid for update;
 if not found then raise exception 'KEY_MANUAL_NOT_FOUND';end if;
 st:=coalesce(p_data->>'state','');
 if st='verified' and r.state='pending' and coalesce(p_data->>'method','') in ('registered_phone','in_person','registered_email') then
   update hnn_key_manual_requests_v271 set state=st,updated_at=now(),verified_at=now(),verified_by=p_actor,verification_method=p_data->>'method' where id=r.id;
 elsif st='sent' and r.state='verified' and coalesce(p_data->>'channel','') in ('zalo','email','sms','in_person') then
   update hnn_key_manual_requests_v271 set state=st,updated_at=now(),sent_at=now(),sent_by=p_actor,delivery_channel=p_data->>'channel' where id=r.id;
 elsif st='rejected' and r.state in ('pending','verified') then
   update hnn_key_manual_requests_v271 set state=st,updated_at=now(),rejected_at=now(),rejected_by=p_actor where id=r.id;
 else raise exception 'KEY_MANUAL_STATE';end if;
 insert into hnn_audit(actor,action) values(p_actor::text,'manual_key_'||st);
 return jsonb_build_object('state',st);
end $$;
revoke all on function public.hnn_key_manual_v271(text,uuid,jsonb) from public,anon,authenticated;
grant execute on function public.hnn_key_manual_v271(text,uuid,jsonb) to service_role;
-- Retire previous automatic claim endpoint at the database privilege layer, if installed.
do $$ begin
 if to_regprocedure('public.hnn_key_request_v27(text,uuid,jsonb)') is not null then
  execute 'revoke execute on function public.hnn_key_request_v27(text,uuid,jsonb) from public,anon,authenticated,service_role';
 end if;
end $$;
notify pgrst,'reload schema';
commit;
