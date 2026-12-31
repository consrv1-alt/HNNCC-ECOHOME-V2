-- ECOHOME NHON BINH | TAT NIEN 2027 | V1.0
-- Run once in Supabase SQL Editor. Public users must never access these tables directly.

create table if not exists public.hnn_tatnien_config_v1(
 id integer primary key check(id=1),
 data jsonb not null default '{"registration_open":false,"event_date":"","event_place":"Ecohome Nhơn Bình","fee":0,"bank_id":"","bank_name":"","bank_account":"","account_name":"","notice":""}'::jsonb,
 revision integer not null default 1,
 updated_at timestamptz not null default now()
);
insert into public.hnn_tatnien_config_v1(id) values(1) on conflict(id) do nothing;

create table if not exists public.hnn_tatnien_codes_v1(
 apartment_code text primary key,
 code_hash text not null,
 active boolean not null default true,
 used_at timestamptz,
 updated_at timestamptz not null default now()
);

create table if not exists public.hnn_tatnien_registrations_v1(
 id uuid primary key default gen_random_uuid(),
 registration_code text not null unique,
 payment_memo text not null unique,
 full_name text not null,
 phone text not null,
 apartment_code text not null unique,
 payment_txn text,
 payment_status text not null default 'pending' check(payment_status in('pending','paid','rejected')),
 review_note text not null default '',
 reviewed_at timestamptz,
 checkin_at timestamptz,
 created_at timestamptz not null default now()
);
create index if not exists hnn_tatnien_reg_status_idx on public.hnn_tatnien_registrations_v1(payment_status,created_at desc);
create unique index if not exists hnn_tatnien_payment_txn_unique on public.hnn_tatnien_registrations_v1(payment_txn) where payment_txn is not null and payment_txn<>'';

alter table public.hnn_tatnien_config_v1 enable row level security;
alter table public.hnn_tatnien_codes_v1 enable row level security;
alter table public.hnn_tatnien_registrations_v1 enable row level security;
revoke all on public.hnn_tatnien_config_v1,public.hnn_tatnien_codes_v1,public.hnn_tatnien_registrations_v1 from anon,authenticated;
grant all on public.hnn_tatnien_config_v1,public.hnn_tatnien_codes_v1,public.hnn_tatnien_registrations_v1 to service_role;

create or replace function public.hnn_tatnien_register_v1(
 p_full_name text,p_phone text,p_apartment text,p_code_hash text,p_payment_txn text default null
) returns jsonb language plpgsql security definer set search_path=public as $$
declare
 code_row public.hnn_tatnien_codes_v1%rowtype;
 reg public.hnn_tatnien_registrations_v1%rowtype;
 memo text;
begin
 select * into code_row from public.hnn_tatnien_codes_v1 where apartment_code=upper(trim(p_apartment)) and code_hash=p_code_hash and active=true for update;
 if not found then raise exception 'TN_CODE_INVALID'; end if;
 if code_row.used_at is not null then raise exception 'TN_CODE_USED'; end if;
 if exists(select 1 from public.hnn_tatnien_registrations_v1 where apartment_code=upper(trim(p_apartment))) then raise exception 'TN_DUPLICATE'; end if;
 memo:='ECO2027-'||upper(substr(replace(gen_random_uuid()::text,'-',''),1,8));
 insert into public.hnn_tatnien_registrations_v1(registration_code,payment_memo,full_name,phone,apartment_code,payment_txn)
 values('TN27-'||upper(substr(replace(gen_random_uuid()::text,'-',''),1,10)),memo,trim(p_full_name),trim(p_phone),upper(trim(p_apartment)),nullif(trim(coalesce(p_payment_txn,'')),'')) returning * into reg;
 update public.hnn_tatnien_codes_v1 set used_at=now() where apartment_code=upper(trim(p_apartment));
 return jsonb_build_object('id',reg.id,'registration_code',reg.registration_code,'payment_memo',reg.payment_memo,'full_name',reg.full_name,'apartment_code',reg.apartment_code,'payment_status',reg.payment_status,'created_at',reg.created_at);
end;$$;
revoke all on function public.hnn_tatnien_register_v1(text,text,text,text,text) from public,anon,authenticated;
grant execute on function public.hnn_tatnien_register_v1(text,text,text,text,text) to service_role;


create or replace function public.hnn_tatnien_checkin_v1(p_registration_code text)
returns jsonb language plpgsql security definer set search_path=public as $$
declare reg public.hnn_tatnien_registrations_v1%rowtype;
begin
 select * into reg from public.hnn_tatnien_registrations_v1 where registration_code=upper(trim(p_registration_code)) for update;
 if not found then raise exception 'TN_CHECKIN_NOT_FOUND'; end if;
 if reg.payment_status<>'paid' then raise exception 'TN_CHECKIN_UNPAID'; end if;
 if reg.checkin_at is not null then raise exception 'TN_CHECKIN_DUPLICATE'; end if;
 update public.hnn_tatnien_registrations_v1 set checkin_at=now() where id=reg.id returning * into reg;
 return jsonb_build_object('id',reg.id,'registration_code',reg.registration_code,'full_name',reg.full_name,'apartment_code',reg.apartment_code,'checkin_at',reg.checkin_at);
end;$$;
revoke all on function public.hnn_tatnien_checkin_v1(text) from public,anon,authenticated;
grant execute on function public.hnn_tatnien_checkin_v1(text) to service_role;
