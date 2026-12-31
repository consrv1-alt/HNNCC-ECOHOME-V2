-- Chạy đoạn SQL này 1 lần trong Supabase -> SQL Editor
create table if not exists public.tatnien_2027_state (
  id text primary key,
  payload jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.tatnien_2027_state enable row level security;

drop policy if exists "Public read tatnien_2027_state" on public.tatnien_2027_state;
create policy "Public read tatnien_2027_state"
  on public.tatnien_2027_state
  for select
  using (true);

insert into public.tatnien_2027_state (id, payload)
values (
  'main',
  '{
    "config": {
      "event_date": "Thứ Bảy, 23/01/2027 (16 tháng Chạp)",
      "event_place": "Nhà sinh hoạt cộng đồng Ecohome Nhơn Bình",
      "fee": 400000,
      "bank_id": "TPB",
      "bank_name": "Ngân Hàng TMCP Tiên Phong",
      "bank_account": "",
      "account_name": "PHAMVANCON",
      "notice": "Mức đóng góp 400.000 đồng/người, cộng với tài trợ và đóng góp tự nguyện (thu – chi công khai minh bạch)."
    },
    "sponsors": [],
    "participants": []
  }'::jsonb
)
on conflict (id) do nothing;
