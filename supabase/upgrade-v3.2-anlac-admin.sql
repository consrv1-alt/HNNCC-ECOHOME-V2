-- Trước khi chạy: thay email ở cuối file bằng Gmail của quản trị viên.
create table if not exists anlac_admins(email text primary key);
create table if not exists anlac_residents(
 user_id uuid primary key references auth.users on delete cascade,
 email text not null, full_name text not null default '' check(length(full_name)<=100),
 apartment text not null check(length(apartment) between 1 and 20),
 status text not null default 'pending' check(status in('pending','approved','blocked')),
 created_at timestamptz not null default now());
create table if not exists anlac_activities(
 id bigint generated always as identity primary key,
 place text not null check(place in('home','temple','fish','garden','bridge','bell')),
 label text not null check(length(label) between 1 and 40),
 emoji text not null default '🪷' check(length(emoji)<=8),
 message text not null default '' check(length(message)<=200),
 sound text not null default 'wish' check(sound in('incense','bell','mo','fish','tree','wish','visit')),
 residents_only boolean not null default false, enabled boolean not null default true, sort int not null default 0);
create or replace function anlac_is_admin() returns boolean language sql stable security definer set search_path=public as
$$ select exists(select 1 from anlac_admins where lower(email)=lower(auth.jwt()->>'email') and auth.jwt()->'app_metadata'->>'provider'='google') $$;
create or replace function anlac_is_resident() returns boolean language sql stable security definer set search_path=public as
$$ select exists(select 1 from anlac_residents where user_id=auth.uid() and status='approved') $$;
alter table anlac_admins enable row level security;
alter table anlac_residents enable row level security;
alter table anlac_activities enable row level security;
create policy res_read on anlac_residents for select using(user_id=auth.uid() or anlac_is_admin());
create policy res_join on anlac_residents for insert with check(user_id=auth.uid() and email=auth.jwt()->>'email' and status='pending');
create policy res_admin_update on anlac_residents for update using(anlac_is_admin()) with check(anlac_is_admin());
create policy res_admin_delete on anlac_residents for delete using(anlac_is_admin());
create policy act_read on anlac_activities for select using(anlac_is_admin() or (enabled and (not residents_only or anlac_is_resident())));
create policy act_admin on anlac_activities for all using(anlac_is_admin()) with check(anlac_is_admin());
insert into anlac_admins values('email-quan-tri@gmail.com') on conflict do nothing;
