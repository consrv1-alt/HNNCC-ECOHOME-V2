-- Chạy sau file v3.2.
create table if not exists anlac_settings(id int primary key check(id=1), data jsonb not null default '{}');
alter table anlac_settings enable row level security;
create policy set_read on anlac_settings for select using(true);
create policy set_admin on anlac_settings for all using(anlac_is_admin()) with check(anlac_is_admin());
-- Nhận cả tài khoản email đã liên kết thêm Google.
create or replace function anlac_is_admin() returns boolean language sql stable security definer set search_path=public as
$$ select exists(select 1 from anlac_admins where lower(email)=lower(auth.jwt()->>'email') and coalesce(auth.jwt()->'app_metadata'->'providers' ? 'google',false)) $$;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('anlac','anlac',true,15728640,array['audio/mpeg','image/png','image/jpeg','image/webp']) on conflict(id) do nothing;
create policy anlac_upload on storage.objects for insert to authenticated with check(bucket_id='anlac' and public.anlac_is_admin());
