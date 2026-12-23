begin;
-- Chỉ cập nhật bucket media công khai hiện có; giữ nguyên các tệp và dữ liệu cư dân.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('hnn-anlac-v34','hnn-anlac-v34',true,20971520,array['audio/mpeg','image/png','image/jpeg','image/webp'])
on conflict(id) do update set public=true,file_size_limit=20971520,allowed_mime_types=excluded.allowed_mime_types;
commit;
