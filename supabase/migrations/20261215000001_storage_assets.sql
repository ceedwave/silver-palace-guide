-- =============================================================
-- 0008. Storage `assets` 버킷 + RLS (Phase 2 이미지 업로더)
--   - 공개 읽기 (public 버킷: CDN URL로 서빙, NEXT_PUBLIC_ASSET_BASE_URL)
--   - 쓰기/수정/삭제는 관리자(is_admin())만
--   - 업로더는 브라우저에서 WebP로 변환 후 업로드하므로 래스터 이미지만 허용 (SVG는 XSS 위험으로 제외)
-- =============================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('assets', 'assets', true, 5242880, array['image/webp', 'image/png', 'image/jpeg'])
on conflict (id) do update
  set public             = excluded.public,
      file_size_limit    = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- 재실행 안전
drop policy if exists assets_public_read  on storage.objects;
drop policy if exists assets_admin_insert on storage.objects;
drop policy if exists assets_admin_update on storage.objects;
drop policy if exists assets_admin_delete on storage.objects;

-- 읽기: 누구나 (목록 조회/다운로드 API 포함)
create policy assets_public_read on storage.objects
  for select
  using (bucket_id = 'assets');

-- 업로드: 관리자만
create policy assets_admin_insert on storage.objects
  for insert to authenticated
  with check (bucket_id = 'assets' and (select public.is_admin()));

-- 교체(upsert)·메타 수정: 관리자만
create policy assets_admin_update on storage.objects
  for update to authenticated
  using (bucket_id = 'assets' and (select public.is_admin()))
  with check (bucket_id = 'assets' and (select public.is_admin()));

-- 삭제: 관리자만
create policy assets_admin_delete on storage.objects
  for delete to authenticated
  using (bucket_id = 'assets' and (select public.is_admin()));
