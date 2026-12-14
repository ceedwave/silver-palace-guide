-- =============================================================
-- 0007. Row Level Security 정책 (docs/db_schema.md §6.2)
-- =============================================================

-- 모든 public 테이블 RLS 활성화
do $$
declare
  t text;
begin
  foreach t in array array[
    'characters', 'motives', 'character_motive_recs', 'materials', 'character_materials',
    'equipment_sets', 'epiphanies', 'catalysts', 'character_equipment_recs', 'party_presets',
    'redeem_codes', 'banners', 'glossary_terms', 'story_cases', 'story_nodes', 'story_clues',
    'profiles', 'user_roster', 'user_materials', 'user_party_builds', 'user_checklists',
    'user_story_node_states', 'user_clue_states', 'user_case_notes', 'user_custom_cases',
    'issue_reports', 'automation_runs'
  ] loop
    execute format('alter table public.%I enable row level security', t);
  end loop;
end;
$$;

-- -------------------------------------------------------------
-- A그룹: 마스터 테이블
-- -------------------------------------------------------------

-- (1) 쓰기: 모든 마스터 테이블은 관리자만 INSERT/UPDATE/DELETE
do $$
declare
  t text;
begin
  foreach t in array array[
    'characters', 'motives', 'character_motive_recs', 'materials', 'character_materials',
    'equipment_sets', 'epiphanies', 'catalysts', 'character_equipment_recs', 'party_presets',
    'redeem_codes', 'banners', 'glossary_terms', 'story_cases', 'story_nodes', 'story_clues'
  ] loop
    execute format(
      'create policy %I on public.%I for insert to authenticated with check ((select public.is_admin()))',
      t || '_admin_insert', t);
    execute format(
      'create policy %I on public.%I for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()))',
      t || '_admin_update', t);
    execute format(
      'create policy %I on public.%I for delete to authenticated using ((select public.is_admin()))',
      t || '_admin_delete', t);
  end loop;
end;
$$;

-- (2) 조회: 예약 공개(publish_at)가 있는 테이블 — 공개 상태 + 공개 시각 도래, 관리자는 전체
do $$
declare
  t text;
begin
  foreach t in array array['characters', 'motives', 'party_presets', 'story_cases'] loop
    execute format(
      'create policy %I on public.%I for select using (
         (status = ''published'' and (publish_at is null or publish_at <= now()))
         or (select public.is_admin())
       )',
      t || '_public_read', t);
  end loop;
end;
$$;

-- (3) 조회: 상태만 있는 테이블 (장비 · 계시 · 촉매)
do $$
declare
  t text;
begin
  foreach t in array array['equipment_sets', 'epiphanies', 'catalysts'] loop
    execute format(
      'create policy %I on public.%I for select using (status = ''published'' or (select public.is_admin()))',
      t || '_public_read', t);
  end loop;
end;
$$;

-- (4) 조회: 상태 컬럼 없는 공용 데이터
create policy materials_public_read      on public.materials      for select using (true);
create policy redeem_codes_public_read   on public.redeem_codes   for select using (true);
create policy banners_public_read        on public.banners        for select using (true);
create policy glossary_terms_public_read on public.glossary_terms for select using (true);

-- (5) 조회: 자식 테이블은 부모 행이 보일 때만 (부모 테이블의 RLS가 서브쿼리에도 적용됨)
create policy character_motive_recs_public_read on public.character_motive_recs for select using (
  exists (select 1 from public.characters c where c.id = character_id)
  and exists (select 1 from public.motives m where m.id = motive_id)
);
create policy character_materials_public_read on public.character_materials for select using (
  exists (select 1 from public.characters c where c.id = character_id)
);
create policy character_equipment_recs_public_read on public.character_equipment_recs for select using (
  exists (select 1 from public.characters c where c.id = character_id)
);
create policy story_nodes_public_read on public.story_nodes for select using (
  exists (select 1 from public.story_cases sc where sc.id = case_id)
);
create policy story_clues_public_read on public.story_clues for select using (
  exists (select 1 from public.story_cases sc where sc.id = case_id)
);

-- -------------------------------------------------------------
-- B그룹: 유저 동기화 테이블 — 본인 행만
-- -------------------------------------------------------------
do $$
declare
  t text;
begin
  foreach t in array array[
    'user_roster', 'user_materials', 'user_checklists', 'user_story_node_states',
    'user_clue_states', 'user_case_notes', 'user_custom_cases'
  ] loop
    execute format(
      'create policy %I on public.%I for all to authenticated
         using ((select auth.uid()) = user_id)
         with check ((select auth.uid()) = user_id)',
      t || '_own_all', t);
  end loop;
end;
$$;

-- user_party_builds: 본인 + 공개 공유 링크 조회 허용
create policy user_party_builds_read on public.user_party_builds for select using (
  is_public = true or (select auth.uid()) = user_id
);
create policy user_party_builds_own_insert on public.user_party_builds for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy user_party_builds_own_update on public.user_party_builds for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy user_party_builds_own_delete on public.user_party_builds for delete to authenticated
  using ((select auth.uid()) = user_id);

-- profiles: 본인/관리자 조회, 본인 수정(권한 컬럼은 트리거로 잠금), INSERT/DELETE는 트리거·CASCADE 전용
create policy profiles_read on public.profiles for select using (
  (select auth.uid()) = id or (select public.is_admin())
);
create policy profiles_own_update on public.profiles for update to authenticated
  using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

-- -------------------------------------------------------------
-- C그룹: 운영 테이블
-- -------------------------------------------------------------

-- issue_reports: 누구나 제보(본인 또는 익명 명의, 초기 상태 강제), 관리자/본인 조회, 관리자 처리
-- (Rate Limit은 제보 API 단계에서 적용)
create policy issue_reports_insert on public.issue_reports for insert to anon, authenticated with check (
  (user_id is null or user_id = (select auth.uid()))
  and status = 'open'
  and admin_note is null
);
create policy issue_reports_read on public.issue_reports for select using (
  (select public.is_admin()) or (user_id is not null and user_id = (select auth.uid()))
);
create policy issue_reports_admin_update on public.issue_reports for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
create policy issue_reports_admin_delete on public.issue_reports for delete to authenticated
  using ((select public.is_admin()));

-- automation_runs: 관리자 전용 (크론/서버는 service role로 RLS 우회)
create policy automation_runs_admin_all on public.automation_runs for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
