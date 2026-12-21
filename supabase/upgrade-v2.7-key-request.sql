begin;
create table if not exists public.hnn_key_requests_v27 (
 id uuid primary key, room text not null, owner_claim text not null, phone_claim text not null,
 claim_hash text not null unique, challenge text not null, state text not null default 'pending' check(state in ('pending','approved','claimed','rejected','expired')),
 created_at timestamptz not null default now(), expires_at timestamptz not null,
 approved_at timestamptz, claimed_at timestamptz, actor uuid, verification_method text,
 cipher text, approved_hash text
);
alter table public.hnn_key_requests_v27 enable row level security;
revoke all on public.hnn_key_requests_v27 from public, anon, authenticated;
grant select,insert,update,delete on public.hnn_key_requests_v27 to service_role;
create index if not exists hnn_key_requests_v27_room_date on public.hnn_key_requests_v27(room,created_at desc);
create or replace function public.hnn_key_request_v27(p_action text, p_actor uuid, p_data jsonb)
returns jsonb language plpgsql set search_path=public,pg_temp as $$
declare r hnn_key_requests_v27%rowtype; current_hash text; outdata jsonb;
begin
 if p_action in ('list','approve','reject') and not exists(select 1 from hnn_admins where user_id=p_actor and role='super') then raise exception 'FORBIDDEN'; end if;
 if p_action='submit' then
   perform pg_advisory_xact_lock(hashtextextended('key-request:'||(p_data->>'room'),0));
   if (select count(*) from hnn_key_requests_v27 where room=p_data->>'room' and created_at>now()-interval '1 hour')>=5 then raise exception 'KEY_RATE'; end if;
   if length(p_data->>'owner') not between 2 and 120 or (p_data->>'room') !~ '^[A-Z0-9]{2,30}$' or (p_data->>'phone') !~ '^0[0-9]{9}$' then raise exception 'KEY_INVALID'; end if;
   insert into hnn_key_requests_v27(id,room,owner_claim,phone_claim,claim_hash,challenge,expires_at)
   values((p_data->>'id')::uuid,p_data->>'room',p_data->>'owner',p_data->>'phone',p_data->>'hash',p_data->>'challenge',now()+interval '72 hours');
   return jsonb_build_object('state','pending');
 end if;
 if p_action='list' then
   update hnn_key_requests_v27 set state='expired',cipher=null,approved_hash=null where state in ('pending','approved') and expires_at<=now();
   delete from hnn_key_requests_v27 where created_at<now()-interval '30 days' and state in ('claimed','rejected','expired');
   select coalesce(jsonb_agg(to_jsonb(x) order by case when x.state='pending' then 0 else 1 end,x.created_at desc),'[]'::jsonb) into outdata from
    (select q.id,q.room,q.owner_claim,q.phone_claim,q.state,q.created_at,q.expires_at,q.approved_at,q.claimed_at,q.actor,q.verification_method,s.owner as registry_owner,s.active as registry_active from hnn_key_requests_v27 q left join hnn_residents s on s.room=q.room order by case when q.state='pending' then 0 else 1 end,q.created_at desc limit 1000) x;
   return outdata;
 end if;
 if p_action not in ('status','claim','approve','reject') then raise exception 'KEY_INVALID'; end if;
 select * into r from hnn_key_requests_v27 where id=(p_data->>'id')::uuid for update;
 if not found then raise exception 'KEY_NOT_FOUND'; end if;
 if p_action in ('status','claim') and r.claim_hash is distinct from p_data->>'hash' then raise exception 'KEY_NOT_FOUND'; end if;
 if r.state in ('pending','approved') and r.expires_at<=now() then
   update hnn_key_requests_v27 set state='expired',cipher=null,approved_hash=null where id=r.id;
   r.state:='expired';
 end if;
 if p_action='status' then return jsonb_build_object('state',r.state,'expiresAt',r.expires_at,'challenge',case when r.state='pending' then r.challenge else null end); end if;
 if p_action='reject' then
   if r.state not in ('pending','approved') then raise exception 'KEY_STATE'; end if;
   update hnn_key_requests_v27 set state='rejected',actor=p_actor,cipher=null,approved_hash=null where id=r.id;
   insert into hnn_audit(actor,action) values(p_actor::text,'key_request_reject');
   return jsonb_build_object('state','rejected');
 end if;
 if p_action='approve' then
   if r.state<>'pending' then raise exception 'KEY_STATE'; end if;
   if r.room is distinct from p_data->>'room' or r.challenge is distinct from p_data->>'challenge' or coalesce(p_data->>'method','') not in ('registered_phone','in_person') then raise exception 'KEY_VERIFY'; end if;
   select code_hash into current_hash from hnn_residents where room=r.room and active for share;
   if current_hash is null or current_hash is distinct from p_data->>'hash' then raise exception 'KEY_MISMATCH'; end if;
   update hnn_key_requests_v27 set state='approved',actor=p_actor,approved_at=now(),expires_at=now()+interval '24 hours',verification_method=p_data->>'method',cipher=p_data->>'cipher',approved_hash=current_hash where id=r.id;
   insert into hnn_audit(actor,action) values(p_actor::text,'key_request_approve');
   return jsonb_build_object('state','approved');
 end if;
 if r.state<>'approved' then return jsonb_build_object('state',r.state); end if;
 select code_hash into current_hash from hnn_residents where room=r.room and active for share;
 if current_hash is null or current_hash is distinct from r.approved_hash then
   update hnn_key_requests_v27 set state='expired',cipher=null,approved_hash=null where id=r.id;
   return jsonb_build_object('state','expired');
 end if;
 update hnn_key_requests_v27 set state='claimed',claimed_at=now(),cipher=null,approved_hash=null where id=r.id;
 return jsonb_build_object('state','claimed','cipher',r.cipher);
end $$;
revoke all on function public.hnn_key_request_v27(text,uuid,jsonb) from public,anon,authenticated;
grant execute on function public.hnn_key_request_v27(text,uuid,jsonb) to service_role;
notify pgrst,'reload schema';
commit;
