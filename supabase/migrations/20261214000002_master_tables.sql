-- =============================================================
-- 0002. A그룹: 게임 마스터 테이블 (Public Read / Admin Write)
-- docs/db_schema.md §3
-- =============================================================

-- 3.1 캐릭터 마스터
create table public.characters (
  id                uuid primary key default gen_random_uuid(),
  slug              text unique not null,
  name_ko           text not null,
  name_en           text,
  aliases           text[] not null default '{}',
  rarity            smallint not null check (rarity in (4, 5)),
  element           public.reactor_element not null,
  role              public.combat_role not null,
  combat_style      text,
  identity          public.identity_type not null,
  avatar_url        text,
  splash_url        text,
  summary           text,
  base_stats        jsonb not null default '{}',
  skills            jsonb not null default '[]',
  synergy_guide     jsonb not null default '{}',
  constellations    jsonb not null default '[]',
  pull_priority_tip text,
  status            public.content_status not null default 'draft',
  publish_at        timestamptz,
  patch_version     text not null default '1.0',
  external_key      text unique,
  source_hash       text,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

-- 3.2 동기 카드(무기) & 추천 매핑
create table public.motives (
  id                uuid primary key default gen_random_uuid(),
  slug              text unique not null,
  name_ko           text not null,
  name_en           text,
  aliases           text[] not null default '{}',
  rarity            smallint not null check (rarity in (3, 4, 5)),
  identity          public.identity_type not null,
  is_signature      boolean not null default false,
  icon_url          text,
  base_stats        jsonb not null default '{}',
  passive_name      text,
  passive_desc      text,
  obtain_source     text,
  status            public.content_status not null default 'draft',
  publish_at        timestamptz,
  patch_version     text not null default '1.0',
  external_key      text unique,
  source_hash       text,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

create table public.character_motive_recs (
  id                uuid primary key default gen_random_uuid(),
  character_id      uuid not null references public.characters(id) on delete cascade,
  motive_id         uuid not null references public.motives(id) on delete cascade,
  rec_tier          text not null check (rec_tier in ('signature', 'best_alt', 'budget')),
  efficiency_pct    numeric(5,1) not null,
  refinement_note   text,
  comment           text,
  sort_order        smallint not null default 0,
  unique (character_id, motive_id)
);

-- 3.3 육성 재화 & 소모량
create table public.materials (
  id                uuid primary key default gen_random_uuid(),
  slug              text unique not null,
  name_ko           text not null,
  aliases           text[] not null default '{}',
  category          text not null,
  rarity            smallint not null default 3,
  icon_url          text,
  farm_location     text,
  stamina_cost      smallint,
  avg_drop_per_run  numeric(6,2),
  open_days         smallint[],
  external_key      text unique,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

create table public.character_materials (
  id                uuid primary key default gen_random_uuid(),
  character_id      uuid not null references public.characters(id) on delete cascade,
  material_id       uuid not null references public.materials(id) on delete cascade,
  usage_type        text not null check (usage_type in ('ascension', 'skill_basic', 'skill_active', 'skill_ult', 'skill_passive')),
  stage_level       smallint not null,
  quantity          integer not null check (quantity > 0),
  unique (character_id, material_id, usage_type, stage_level)
);

-- 3.4 장비 4세트 · 계시 · 촉매
create table public.equipment_sets (
  id                uuid primary key default gen_random_uuid(),
  slug              text unique not null,
  name_ko           text not null,
  icon_url          text,
  set_bonus_2pc     text,
  set_bonus_4pc     text not null,
  fixed_stats_info  jsonb not null default '{}',
  farm_location     text,
  status            public.content_status not null default 'published',
  external_key      text unique,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

create table public.epiphanies (
  id                uuid primary key default gen_random_uuid(),
  slug              text unique not null,
  name_ko           text not null,
  icon_url          text,
  unique_passive    text not null,
  recommended_subs  text[] not null default '{}',
  obtain_source     text,
  status            public.content_status not null default 'published',
  external_key      text unique,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

create table public.catalysts (
  id                uuid primary key default gen_random_uuid(),
  slug              text unique not null,
  name_ko           text not null,
  aliases           text[] not null default '{}',
  icon_url          text,
  cost              smallint not null check (cost between 1 and 6),
  element           public.reactor_element,
  synergy_tags      text[] not null default '{}',
  effect_desc       text not null,
  status            public.content_status not null default 'published',
  external_key      text unique,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

create table public.character_equipment_recs (
  id                uuid primary key default gen_random_uuid(),
  character_id      uuid not null references public.characters(id) on delete cascade,
  equipment_set_id  uuid references public.equipment_sets(id) on delete set null,
  epiphany_id       uuid references public.epiphanies(id) on delete set null,
  priority_stats    text[] not null default '{}',
  comment           text,
  sort_order        smallint not null default 0
);

-- 3.5 파티 프리셋 (촉매 14코스트 검증 트리거는 0006)
create table public.party_presets (
  id                uuid primary key default gen_random_uuid(),
  slug              text unique not null,
  title             text not null,
  tier_type         public.party_tier_type not null,
  main_element      public.reactor_element,
  tags              text[] not null default '{}',
  members           jsonb not null,
  catalyst_plan     jsonb not null default '{}',
  rotation_timeline jsonb not null default '[]',
  pros              text[] not null default '{}',
  cons              text[] not null default '{}',
  summary           text,
  status            public.content_status not null default 'draft',
  publish_at        timestamptz,
  patch_version     text not null default '1.0',
  external_key      text unique,
  source_hash       text,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

-- 3.6 리딤코드 · 배너 · 용어사전
create table public.redeem_codes (
  id                uuid primary key default gen_random_uuid(),
  code              text unique not null,
  rewards           text not null,
  expires_at        timestamptz,
  is_active         boolean not null default true,
  source_url        text,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

create table public.banners (
  id                uuid primary key default gen_random_uuid(),
  title             text not null,
  banner_type       text not null check (banner_type in ('character', 'motive', 'beginner', 'standard')),
  featured_ids      uuid[] not null default '{}',
  banner_image_url  text,
  starts_at         timestamptz not null,
  ends_at           timestamptz not null,
  patch_version     text not null default '1.0',
  created_at        timestamptz not null default now()
);

create table public.glossary_terms (
  id                uuid primary key default gen_random_uuid(),
  term_ko           text unique not null,
  term_en           text,
  short_desc        text not null,
  detail_desc       text,
  category          text not null default 'combat'
);

-- 3.7 추리 사건 · 분기 그래프 · 단서
create table public.story_cases (
  id                uuid primary key default gen_random_uuid(),
  slug              text unique not null,
  chapter_code      text not null,
  title             text not null,
  case_type         public.story_case_type not null default 'main',
  summary           text,
  cover_image_url   text,
  default_spoiler   boolean not null default true,
  sort_order        integer not null default 0,
  status            public.content_status not null default 'draft',
  publish_at        timestamptz,
  patch_version     text not null default '1.0',
  external_key      text unique,
  source_hash       text,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

create table public.story_nodes (
  id                  uuid primary key default gen_random_uuid(),
  case_id             uuid not null references public.story_cases(id) on delete cascade,
  parent_node_id      uuid references public.story_nodes(id) on delete set null,
  node_type           public.story_node_type not null,
  title               text not null,
  choice_label        text,
  required_clue_ids   uuid[] not null default '{}',
  outcome_summary     text,
  reward_note         text,
  is_missable         boolean not null default false,
  is_spoiler          boolean not null default true,
  layout_meta         jsonb not null default '{}',
  sort_order          integer not null default 0,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);

create table public.story_clues (
  id                uuid primary key default gen_random_uuid(),
  case_id           uuid not null references public.story_cases(id) on delete cascade,
  title             text not null,
  clue_type         public.clue_type not null,
  location_hint     text,
  description       text not null,
  linked_node_ids   uuid[] not null default '{}',
  icon_url          text,
  is_spoiler        boolean not null default false,
  sort_order        integer not null default 0,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);
