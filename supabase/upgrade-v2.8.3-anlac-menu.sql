begin;
create table if not exists public.hnn_menu_v281(
 id integer primary key check(id=1), items jsonb, revision integer not null default 0,
 updated_at timestamptz not null default now()
);
insert into public.hnn_menu_v281(id) values(1) on conflict do nothing;
alter table public.hnn_menu_v281 enable row level security;
revoke all on public.hnn_menu_v281 from public,anon,authenticated;
grant select,update on public.hnn_menu_v281 to service_role;
create or replace function public.hnn_menu_rpc_v281(p_action text,p_actor uuid,p_data jsonb)
returns jsonb language plpgsql set search_path=public,pg_temp as $$
declare r hnn_menu_v281%rowtype;
begin
 if p_action='get' then
  select * into r from hnn_menu_v281 where id=1;
  return jsonb_build_object('items',r.items,'revision',r.revision);
 end if;
 if p_action<>'save' or not exists(select 1 from hnn_admins where user_id=p_actor and role='super') then raise exception 'V28_FORBIDDEN';end if;
 if jsonb_typeof(p_data->'items') is distinct from 'array' or jsonb_array_length(p_data->'items')>36 then raise exception 'V28_INVALID';end if;
 update hnn_menu_v281 set items=p_data->'items',revision=revision+1,updated_at=now()
 where id=1 and revision=(p_data->>'revision')::integer returning * into r;
 if not found then raise exception 'V281_MENU_CONFLICT';end if;
 insert into hnn_audit(actor,action) values(p_actor::text,'v281_menu_save');
 return jsonb_build_object('items',r.items,'revision',r.revision);
end $$;
revoke all on function public.hnn_menu_rpc_v281(text,uuid,jsonb) from public,anon,authenticated;
grant execute on function public.hnn_menu_rpc_v281(text,uuid,jsonb) to service_role;
notify pgrst,'reload schema';
commit;
