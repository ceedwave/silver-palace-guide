-- =============================================================
-- 0001. 공통 Enum 타입 & 헬퍼 함수 (docs/db_schema.md §2)
-- =============================================================

-- gen_random_uuid()는 PostgreSQL 13+ 코어 함수이므로 별도 확장 불필요

-- 콘텐츠 공개 상태 (자동화 파이프라인 연동)
create type public.content_status as enum ('draft', 'pending_review', 'published', 'archived');

-- 유저 권한
create type public.user_role as enum ('user', 'admin');

-- 7개 리액터 속성
create type public.reactor_element as enum (
  'fulmen', 'ignis', 'glacies', 'gravitas', 'radiatio', 'alba', 'ferrugo'
);

-- 4대 전투 역할군
create type public.combat_role as enum ('dps', 'suppressor', 'support', 'healer');

-- 6대 신분 (캐릭터-동기 카드 패시브 매칭 키)
create type public.identity_type as enum (
  'hero', 'guardian', 'outlaw', 'savior', 'victim', 'witness'
);

-- 파티 분류 (값 표기는 스펙 확정본 그대로 유지)
create type public.party_tier_type as enum ('biS', 'alternative', 'budget');

-- 제보 상태
create type public.report_status as enum ('open', 'in_progress', 'resolved', 'dismissed');

-- 스토리 사건 분류
create type public.story_case_type as enum ('main', 'side', 'character', 'event');

-- 스토리 분기 노드 유형
create type public.story_node_type as enum ('scene', 'choice', 'deduction', 'ending');

-- 단서 유형
create type public.clue_type as enum ('evidence', 'testimony', 'document', 'suspect');

-- updated_at 자동 갱신 트리거 함수 (부착은 0006에서 일괄 수행)
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;
