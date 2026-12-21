begin;
-- Requires the V2.7.1 manual-key migration. Existing requests are not emailed retroactively.
alter table public.hnn_key_manual_requests_v271
  add column if not exists email_notice_state text not null default 'not_requested' check(email_notice_state in ('not_requested','pending','sending','accepted','failed')),
  add column if not exists email_notice_attempts integer not null default 0,
  add column if not exists email_notice_attempt_id uuid,
  add column if not exists email_notice_updated_at timestamptz,
  add column if not exists email_notice_error text;
create or replace function public.hnn_key_manual_v271(p_action text,p_actor uuid,p_data jsonb)
returns jsonb language plpgsql set search_path=public,pg_temp as $$
declare r hnn_key_manual_requests_v271%rowtype; n_attempt integer; q text; st text; pg integer; total bigint; result jsonb; counts jsonb; new_id uuid;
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
   insert into hnn_key_manual_requests_v271(room,phone_claim,email_claim,owner_claim,email_notice_state) values(p_data->>'room',p_data->>'phone',p_data->>'email',p_data->>'owner','pending') returning id into new_id;
   return jsonb_build_object('ok',true,'notice_id',new_id);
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

create or replace function public.hnn_key_email_v272(p_action text,p_id uuid,p_attempt uuid,p_result text)
returns jsonb language plpgsql set search_path=public,pg_temp as $$
declare r hnn_key_manual_requests_v271%rowtype; attempt uuid;
begin
 select * into r from hnn_key_manual_requests_v271 where id=p_id for update;
 if not found then return jsonb_build_object('claimed',false); end if;
 if p_action='claim' then
  if r.email_notice_state not in ('pending','failed','sending') or r.email_notice_attempts>=5 or r.state not in ('pending','verified') then return jsonb_build_object('claimed',false); end if;
  if r.email_notice_updated_at>now()-interval '60 seconds' then return jsonb_build_object('claimed',false);end if;
  if r.created_at<now()-interval '23 hours' then return jsonb_build_object('claimed',false);end if;
  attempt:=gen_random_uuid();
  update hnn_key_manual_requests_v271 set email_notice_state='sending',email_notice_attempt_id=attempt,email_notice_attempts=email_notice_attempts+1,email_notice_updated_at=now(),email_notice_error=null where id=p_id;
  return jsonb_build_object('claimed',true,'attempt',attempt);
 elsif p_action='finish' then
  if r.email_notice_state<>'sending' or r.email_notice_attempt_id is distinct from p_attempt then return jsonb_build_object('updated',false);end if;
  if p_result not in ('accepted','missing_config','provider_rejected','timeout_or_network','invalid_configuration') then raise exception 'KEY_MANUAL_INVALID';end if;
  update hnn_key_manual_requests_v271 set email_notice_state=case when p_result='accepted' then 'accepted' else 'failed' end,email_notice_updated_at=now(),email_notice_error=case when p_result='accepted' then null else p_result end where id=p_id;
  return jsonb_build_object('updated',true);
 end if;
 raise exception 'KEY_MANUAL_INVALID';
end $$;
revoke all on function public.hnn_key_email_v272(text,uuid,uuid,text) from public,anon,authenticated;
grant execute on function public.hnn_key_email_v272(text,uuid,uuid,text) to service_role;
notify pgrst,'reload schema';
commit;
