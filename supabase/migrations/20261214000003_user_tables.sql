-- =============================================================
-- 0003. B그룹: 유저 동기화 테이블 (Cloud SSO / Own RLS)
-- docs/db_schema.md §4
-- =============================================================

-- 1) 프로필 & 권한 (auth.users 1:1, 탈퇴 시 CASCADE)
create table public.profiles (
  id                uuid primary key references auth.users(id) on delete cascade,
  role              public.user_role not null default 'user',
  auth_provider     text not null default 'google',  -- 'google' | 'discord' | 'naver'
  naver_id          text unique,                     -- Naver Custom OAuth 고유 식별자 (조회 키)
  display_name      text,
  avatar_url        text,
  preferences       jsonb not null default '{"theme":"light"}',
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

-- 2) 내 보유 캐릭터 & 육성 목표
create table public.user_roster (
  user_id            uuid not null references public.profiles(id) on delete cascade,
  character_id       uuid not null references public.characters(id) on delete cascade,
  owned              boolean not null default true,
  constellation      smallint not null default 0 check (constellation between 0 and 6),
  current_level      smallint not null default 1,
  target_level       smallint not null default 80,
  skill_levels       jsonb not null default '{"basic":1,"active":1,"ult":1}',
  target_skills      jsonb not null default '{"basic":8,"active":8,"ult":8}',
  equipped_motive_id uuid references public.motives(id) on delete set null,
  updated_at         timestamptz not null default now(),
  primary key (user_id, character_id)
);

-- 3) 내 보유 육성 재화량
create table public.user_materials (
  user_id           uuid not null references public.profiles(id) on delete cascade,
  material_id       uuid not null references public.materials(id) on delete cascade,
  owned_quantity    integer not null default 0 check (owned_quantity >= 0),
  updated_at        timestamptz not null default now(),
  primary key (user_id, material_id)
);

-- 4) 커스텀 파티 & 촉매 14코스트 빌드 (공유 링크)
create table public.user_party_builds (
  id                uuid primary key default gen_random_uuid(),
  user_id           uuid not null references public.profiles(id) on delete cascade,
  share_code        text unique not null,
  title             text not null,
  members           jsonb not null,
  catalyst_plan     jsonb not null,
  is_public         boolean not null default false,
  updated_at        timestamptz not null default now()
);

-- 5) 일일/주간 숙제 & 사용 완료 리딤코드
create table public.user_checklists (
  user_id           uuid not null references public.profiles(id) on delete cascade,
  checklist_key     text not null,
  completed         boolean not null default false,
  reset_bucket      text,
  updated_at        timestamptz not null default now(),
  primary key (user_id, checklist_key)
);

-- 6) 스토리 분기 선택·진행 상태 (노드 단위 Upsert)
create table public.user_story_node_states (
  user_id           uuid not null references public.profiles(id) on delete cascade,
  node_id           uuid not null references public.story_nodes(id) on delete cascade,
  case_id           uuid not null references public.story_cases(id) on delete cascade,
  state             text not null check (state in ('selected', 'visited', 'completed')),
  updated_at        timestamptz not null default now(),
  primary key (user_id, node_id)
);

-- 7) 단서 획득 체크 & 단서별 개인 메모
create table public.user_clue_states (
  user_id           uuid not null references public.profiles(id) on delete cascade,
  clue_id           uuid not null references public.story_clues(id) on delete cascade,
  case_id           uuid not null references public.story_cases(id) on delete cascade,
  collected         boolean not null default false,
  suspect_tag       text,
  personal_note     text,
  updated_at        timestamptz not null default now(),
  primary key (user_id, clue_id)
);

-- 8) 사건별 자유 추리 가설 노트 & 스포일러 해제
create table public.user_case_notes (
  user_id           uuid not null references public.profiles(id) on delete cascade,
  case_id           uuid not null references public.story_cases(id) on delete cascade,
  hypothesis_md     text not null default '',
  spoiler_unlocked  boolean not null default false,
  updated_at        timestamptz not null default now(),
  primary key (user_id, case_id)
);

-- 9) 자유 사건 수첩
create table public.user_custom_cases (
  id                uuid primary key default gen_random_uuid(),
  user_id           uuid not null references public.profiles(id) on delete cascade,
  title             text not null,
  chapter_tag       text,
  nodes_json        jsonb not null default '[]',
  edges_json        jsonb not null default '[]',
  clues_json        jsonb not null default '[]',
  hypothesis_md     text not null default '',
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);
