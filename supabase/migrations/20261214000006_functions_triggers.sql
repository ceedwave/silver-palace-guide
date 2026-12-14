-- =============================================================
-- 0006. 권한 헬퍼 · 인증 트리거 · 무결성 트리거
-- =============================================================

-- -------------------------------------------------------------
-- 1) 관리자 판별 (RLS 정책에서 사용, profiles RLS 재귀 방지를 위해 SECURITY DEFINER)
-- -------------------------------------------------------------
create or replace function public.is_admin()
returns boolean
language sql
security definer
stable
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated, service_role;

-- -------------------------------------------------------------
-- 2) auth.users → profiles 자동 생성 (항상 role = 'user')
--    auth_provider / naver_id는 service role만 쓸 수 있는 raw_app_meta_data에서만 읽는다.
--    (raw_user_meta_data는 사용자가 수정 가능하므로 권한·식별 키에 사용 금지)
-- -------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_provider text := coalesce(
    new.raw_app_meta_data ->> 'auth_provider',
    new.raw_app_meta_data ->> 'provider',
    'google'
  );
begin
  insert into public.profiles (id, role, auth_provider, naver_id, display_name, avatar_url)
  values (
    new.id,
    'user',
    v_provider,
    case when v_provider = 'naver' then new.raw_app_meta_data ->> 'naver_id' end,
    coalesce(
      new.raw_user_meta_data ->> 'display_name',
      new.raw_user_meta_data ->> 'full_name',
      new.raw_user_meta_data ->> 'name'
    ),
    coalesce(
      new.raw_user_meta_data ->> 'avatar_url',
      new.raw_user_meta_data ->> 'picture'
    )
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- -------------------------------------------------------------
-- 3) profiles 권한 컬럼 잠금
--    JWT로 접근한 사용자(auth.uid() 존재)는 role / auth_provider / naver_id / id 변경 불가.
--    SQL Editor(postgres) 및 service role(auth.uid() 없음)만 변경 가능 → 관리자 최초 지정 경로.
-- -------------------------------------------------------------
create or replace function public.prevent_profile_privilege_change()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if auth.uid() is not null and (
       new.id is distinct from old.id
    or new.role is distinct from old.role
    or new.auth_provider is distinct from old.auth_provider
    or new.naver_id is distinct from old.naver_id
  ) then
    raise exception 'profiles 권한/식별 컬럼(role, auth_provider, naver_id)은 변경할 수 없습니다.'
      using errcode = 'insufficient_privilege';
  end if;
  return new;
end;
$$;

create trigger profiles_lock_privileged_columns
  before update on public.profiles
  for each row execute function public.prevent_profile_privilege_change();

-- -------------------------------------------------------------
-- 4) 촉매 14코스트 / 슬롯당 3개 검증 (party_presets, user_party_builds)
--    - 빈 '{}'(초안)는 허용
--    - 슬롯 간 동일 촉매 중복 장착도 각각 코스트로 합산 (unnest + join, 중복 보존)
--    - 존재하지 않거나 조회 불가한 촉매 ID는 거부
--    - 통과 시 total_cost를 실제 합계로 정규화
-- -------------------------------------------------------------
create or replace function public.validate_catalyst_plan()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_plan    jsonb := new.catalyst_plan;
  v_slots   jsonb;
  v_slot    jsonb;
  v_ids     uuid[] := '{}';
  v_total   integer;
  v_missing integer;
begin
  if v_plan is null or v_plan = '{}'::jsonb then
    return new;
  end if;

  if jsonb_typeof(v_plan) <> 'object' then
    raise exception 'catalyst_plan은 JSON 객체여야 합니다.' using errcode = 'check_violation';
  end if;

  v_slots := coalesce(v_plan -> 'slots', '[]'::jsonb);
  if jsonb_typeof(v_slots) <> 'array' then
    raise exception 'catalyst_plan.slots는 배열이어야 합니다.' using errcode = 'check_violation';
  end if;
  if jsonb_array_length(v_slots) > 4 then
    raise exception '파티 슬롯은 최대 4개입니다.' using errcode = 'check_violation';
  end if;

  for v_slot in select value from jsonb_array_elements(v_slots) loop
    if jsonb_typeof(coalesce(v_slot -> 'catalyst_ids', '[]'::jsonb)) <> 'array' then
      raise exception 'catalyst_ids는 배열이어야 합니다.' using errcode = 'check_violation';
    end if;
    if jsonb_array_length(coalesce(v_slot -> 'catalyst_ids', '[]'::jsonb)) > 3 then
      raise exception '슬롯당 촉매는 최대 3개까지 장착할 수 있습니다. (slot %)', v_slot ->> 'slot'
        using errcode = 'check_violation';
    end if;
    v_ids := v_ids || array(
      select value::uuid from jsonb_array_elements_text(coalesce(v_slot -> 'catalyst_ids', '[]'::jsonb))
    );
  end loop;

  select coalesce(sum(c.cost), 0), count(*) - count(c.id)
    into v_total, v_missing
  from unnest(v_ids) as u(catalyst_id)
  left join public.catalysts c on c.id = u.catalyst_id;

  if v_missing > 0 then
    raise exception '존재하지 않는 촉매 ID가 포함되어 있습니다.' using errcode = 'foreign_key_violation';
  end if;

  if v_total > 14 then
    raise exception '파티 전체 촉매 코스트는 14를 초과할 수 없습니다. (현재 %)', v_total
      using errcode = 'check_violation';
  end if;

  new.catalyst_plan := jsonb_set(v_plan, '{total_cost}', to_jsonb(v_total));
  return new;
end;
$$;

create trigger party_presets_validate_catalyst_plan
  before insert or update of catalyst_plan on public.party_presets
  for each row execute function public.validate_catalyst_plan();

create trigger user_party_builds_validate_catalyst_plan
  before insert or update of catalyst_plan on public.user_party_builds
  for each row execute function public.validate_catalyst_plan();

-- -------------------------------------------------------------
-- 5) updated_at 자동 갱신 — 마스터 + profiles + 모든 user_* 테이블
-- -------------------------------------------------------------
do $$
declare
  t text;
begin
  foreach t in array array[
    -- 마스터
    'characters', 'motives', 'materials', 'equipment_sets', 'epiphanies', 'catalysts',
    'party_presets', 'redeem_codes', 'story_cases', 'story_nodes', 'story_clues',
    -- 유저
    'profiles', 'user_roster', 'user_materials', 'user_party_builds', 'user_checklists',
    'user_story_node_states', 'user_clue_states', 'user_case_notes', 'user_custom_cases'
  ] loop
    execute format(
      'create trigger %I before update on public.%I for each row execute function public.set_updated_at()',
      t || '_set_updated_at', t
    );
  end loop;
end;
$$;
