-- Additive migration only. Does not reset or modify old records.
begin;
create table if not exists public.hnn_import_files (
 id uuid primary key,
 filename text not null,
 original_b64 text not null check(length(original_b64) <= 700000), -- AES-GCM ciphertext
 original_digest text not null check(original_digest ~ '^[0-9a-f]{64}$'),
 rows jsonb not null check(jsonb_typeof(rows)='array' and jsonb_array_length(rows) between 1 and 5000),
 mode text not null check(mode in ('skip','replace')),
 created_by text not null,
 created_at timestamptz not null default now(),
 synced_at timestamptz,
 result jsonb
);
alter table public.hnn_import_files enable row level security;
revoke all on public.hnn_import_files from public,anon,authenticated;
grant all on public.hnn_import_files to service_role;
create or replace function public.hnn_import(p_action text,p_role text,p_actor text,p_id uuid,p_data jsonb)
returns jsonb language plpgsql set search_path=public as $$
declare f hnn_import_files%rowtype; c jsonb; item jsonb; hashes jsonb; h text; written jsonb:='[]'; added int:=0; updated int:=0; skipped int:=0; found_old boolean; meta jsonb;
begin
 if p_role is distinct from 'super' then raise exception 'FORBIDDEN'; end if;
 if p_action='list' then
  return coalesce((select jsonb_agg(to_jsonb(x) order by x.created_at desc) from
   (select id,filename,mode,created_at,synced_at,result,jsonb_array_length(rows) as row_count from hnn_import_files order by created_at desc limit 50) x),'[]');
 end if;
 if p_action='save' then
  insert into hnn_import_files(id,filename,original_b64,original_digest,rows,mode,created_by)
  values(p_id,p_data->>'filename',p_data->>'original_b64',p_data->>'original_digest',p_data->'rows',p_data->>'mode',p_actor)
  on conflict(id) do nothing;
  if found then
    insert into hnn_audit(actor,action) values(p_actor,'import_save');
  else
    select * into f from hnn_import_files where id=p_id;
    if f.created_by is distinct from p_actor or f.filename is distinct from p_data->>'filename'
       or f.original_digest is distinct from p_data->>'original_digest' or f.rows is distinct from p_data->'rows'
       or f.mode is distinct from p_data->>'mode' then raise exception 'IMPORT_CONFLICT'; end if;
  end if;
  return jsonb_build_object('id',p_id);
 end if;
 if p_action='sync' then
  -- Use the same configuration lock as original hnn_action (including voting/opening).
  select data into c from hnn_config where id=1 for update;
  if c is null or coalesce((c->>'locked')::boolean,true) or coalesce((c->>'votingOpen')::boolean,true) then raise exception 'ROSTER_LOCKED'; end if;
 end if;
 select * into f from hnn_import_files where id=p_id for update;
 if not found then raise exception 'IMPORT_NOT_FOUND'; end if;
 meta:=jsonb_build_object('id',f.id,'filename',f.filename,'mode',f.mode,'created_at',f.created_at,'synced_at',f.synced_at,'result',f.result,'row_count',jsonb_array_length(f.rows));
 if p_action='get' then return meta||jsonb_build_object('original_b64',f.original_b64);
 elsif p_action='rows' then return meta||jsonb_build_object('rows',f.rows);
 elsif p_action='delete' then
  delete from hnn_import_files where id=p_id;
  insert into hnn_audit(actor,action) values(p_actor,'import_delete');
  return jsonb_build_object('ok',true);
 elsif p_action='sync' then
  if f.synced_at is not null then return f.result||jsonb_build_object('already',true,'written','[]'::jsonb); end if;
  -- For destructive replacement, verify the set of existing apartments still matches the confirmed preview.
  if f.mode='replace' then
   select coalesce(jsonb_agg(r.room),'[]'::jsonb) into meta
    from hnn_residents r join jsonb_array_elements(f.rows) x on r.room=x->>'room';
   if jsonb_typeof(p_data->'expected_existing') is distinct from 'array' or
      not (meta @> (p_data->'expected_existing') and meta <@ (p_data->'expected_existing')) then
      raise exception 'IMPORT_CONFLICT';
   end if;
  end if;
  hashes:=p_data->'hashes';
  if jsonb_typeof(hashes) is distinct from 'object' then raise exception 'INVALID_IMPORT'; end if;
  for item in select * from jsonb_array_elements(f.rows) loop
   h:=hashes->>(item->>'room');
   if h is null or h !~ '^[0-9a-f]{64}$' then raise exception 'INVALID_IMPORT'; end if;
   select exists(select 1 from hnn_residents where room=item->>'room') into found_old;
   if found_old and f.mode='skip' then skipped:=skipped+1;continue; end if;
   insert into hnn_residents(room,owner,area,weight,active,code_hash)
   values(item->>'room',item->>'owner',(item->>'area')::numeric,(item->>'weight')::numeric,(item->>'active')::boolean,h)
   on conflict(room) do update set owner=excluded.owner,area=excluded.area,weight=excluded.weight,active=excluded.active,code_hash=excluded.code_hash;
   if found_old then updated:=updated+1;else added:=added+1;end if;
   written:=written||jsonb_build_array(item->>'room');
  end loop;
  meta:=jsonb_build_object('added',added,'updated',updated,'skipped',skipped,'total',jsonb_array_length(f.rows));
  update hnn_import_files set synced_at=now(),result=meta where id=p_id;
  insert into hnn_audit(actor,action) values(p_actor,'import_sync');
  return meta||jsonb_build_object('written',written,'already',false);
 end if;
 raise exception 'FORBIDDEN';
end $$;
revoke all on function public.hnn_import(text,text,text,uuid,jsonb) from public,anon,authenticated;
grant execute on function public.hnn_import(text,text,text,uuid,jsonb) to service_role;
commit;
