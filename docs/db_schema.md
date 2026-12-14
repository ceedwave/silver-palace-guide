# 《실버 팰리스》 가이드북 — 데이터베이스 상세 명세서 (DB Schema)

> **DBMS**: PostgreSQL 15+ (Supabase) | **보안 모델**: Row Level Security (RLS)  
> **설계 원칙**: 마스터 데이터와 유저 동기화 데이터 완전 분리 · 자동화/외부 매핑 대비 컬럼 내장

---

## 1. 엔티티 관계도 (ERD)

```mermaid
erDiagram
    profiles ||--o{ user_roster : "owns"
    profiles ||--o{ user_materials : "tracks"
    profiles ||--o{ user_party_builds : "saves"
    profiles ||--o{ user_checklists : "checks"
    profiles ||--o{ user_story_node_states : "tracks_branches"
    profiles ||--o{ user_clue_states : "collects_clues"
    profiles ||--o{ user_case_notes : "writes_notes"
    profiles ||--o{ user_custom_cases : "creates_freeform"
    profiles ||--o{ issue_reports : "submits"

    story_cases ||--o{ story_nodes : "branches_into"
    story_cases ||--o{ story_clues : "contains_clues"
    story_nodes ||--o{ user_story_node_states : "marked_by"
    story_clues ||--o{ user_clue_states : "noted_by"
    story_cases ||--o{ user_case_notes : "annotated_in"

    characters ||--o{ character_motive_recs : "recommends"
    motives ||--o{ character_motive_recs : "recommended_for"
    characters ||--o{ character_materials : "requires"
    materials ||--o{ character_materials : "used_by"
    characters ||--o{ character_equipment_recs : "equips"
    equipment_sets ||--o{ character_equipment_recs : "assigned_to"
    epiphanies ||--o{ character_equipment_recs : "core_for"

    characters ||--o{ user_roster : "owned_as"
    motives ||--o{ user_roster : "equipped_in"
    materials ||--o{ user_materials : "counted_in"

    party_presets }o--o{ characters : "slots_jsonb"
    party_presets }o--o{ catalysts : "catalyst_plan_jsonb"
```

---

## 2. 공통 Enum 및 자동화 메타 컬럼 규칙

### 2.1 핵심 Enum 타입

```sql
-- 콘텐츠 공개 상태 (자동화 파이프라인 연동)
CREATE TYPE content_status AS ENUM ('draft', 'pending_review', 'published', 'archived');

-- 유저 권한
CREATE TYPE user_role AS ENUM ('user', 'admin');

-- 7개 리액터 속성
CREATE TYPE reactor_element AS ENUM (
  'fulmen', 'ignis', 'glacies', 'gravitas', 'radiatio', 'alba', 'ferrugo'
);

-- 4대 전투 역할군
CREATE TYPE combat_role AS ENUM ('dps', 'suppressor', 'support', 'healer');

-- 6대 신분 (캐릭터-동기 카드 패시브 매칭 키)
CREATE TYPE identity_type AS ENUM (
  'hero', 'guardian', 'outlaw', 'savior', 'victim', 'witness'
);

-- 파티 분류
CREATE TYPE party_tier_type AS ENUM ('biS', 'alternative', 'budget');

-- 제보 상태
CREATE TYPE report_status AS ENUM ('open', 'in_progress', 'resolved', 'dismissed');

-- 스토리 사건 분류
CREATE TYPE story_case_type AS ENUM ('main', 'side', 'character', 'event');

-- 스토리 분기 노드 유형
CREATE TYPE story_node_type AS ENUM ('scene', 'choice', 'deduction', 'ending');

-- 단서 유형
CREATE TYPE clue_type AS ENUM ('evidence', 'testimony', 'document', 'suspect');
```

### 2.2 마스터 테이블 공통 확장 컬럼
모든 주요 게임 마스터 테이블은 아래 운영·자동화 컬럼을 포함한다.

| 컬럼명 | 타입 | 설명 |
| :--- | :--- | :--- |
| `status` | `content_status` | 기본값 `'draft'`. 공개 조회는 `'published'` + `publish_at <= now()`만 허용 |
| `publish_at` | `timestamptz` | 예약 공개 시각 (NULL이면 `published` 즉시 공개) |
| `patch_version` | `text` | 기준 버전 표기 (예: `'1.0'`, `'1.1'`) |
| `external_key` | `text UNIQUE` | 향후 외부 위키/GitHub 오픈 DB 자동 Upsert 매핑 키 |
| `source_hash` | `text` | 원본 문서 해시 (변경 감지 및 불필요한 AI 재파싱 방지) |
| `aliases` | `text[]` | 별칭 검색 배열 (영문명, CBT명, 커뮤니티 줄임말) |
| `created_at` / `updated_at` | `timestamptz` | 생성/최종 수정 시각 (트리거 자동 갱신) |

---

## 3. A그룹: 게임 마스터 테이블 (Public Read / Admin Write)

### 3.1 `characters` (캐릭터 마스터)

```sql
CREATE TABLE characters (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug              text UNIQUE NOT NULL,           -- URL 경로용 (예: 'cinderella')
  name_ko           text NOT NULL,
  name_en           text,
  aliases           text[] NOT NULL DEFAULT '{}',
  rarity            smallint NOT NULL CHECK (rarity IN (4, 5)),
  element           reactor_element NOT NULL,       -- 7대 리액터 속성
  role              combat_role NOT NULL,           -- 4대 역할군
  combat_style      text,                           -- 11개 세부 전투 스타일 (예: '격파 제압')
  identity          identity_type NOT NULL,         -- 6대 신분 (동기 카드 매칭 기준)
  avatar_url        text,
  splash_url        text,
  summary           text,                           -- 캐릭터 한 줄 요약
  base_stats        jsonb NOT NULL DEFAULT '{}',    -- { hp, atk, def, crit_rate, crit_dmg, energy }
  skills            jsonb NOT NULL DEFAULT '[]',    -- [{ key, name, type, multipliers, desc, priority }]
  synergy_guide     jsonb NOT NULL DEFAULT '{}',    -- { trigger_conditions, quick_swap_tip, reactor_combo, execution_tip }
  constellations    jsonb NOT NULL DEFAULT '[]',    -- [{ rank: 1..6, name, effect, value_rating, comment }]
  pull_priority_tip text,                           -- 예: "명함+전무 > 1돌+대체무기"
  status            content_status NOT NULL DEFAULT 'draft',
  publish_at        timestamptz,
  patch_version     text NOT NULL DEFAULT '1.0',
  external_key      text UNIQUE,
  source_hash       text,
  created_at        timestamptz NOT NULL DEFAULT now(),
  updated_at        timestamptz NOT NULL DEFAULT now()
);
```

### 3.2 `motives` (동기 카드 / 무기) & `character_motive_recs` (추천 매핑)

```sql
CREATE TABLE motives (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug              text UNIQUE NOT NULL,
  name_ko           text NOT NULL,
  name_en           text,
  aliases           text[] NOT NULL DEFAULT '{}',
  rarity            smallint NOT NULL CHECK (rarity IN (3, 4, 5)),
  identity          identity_type NOT NULL,         -- 일치하는 캐릭터만 패시브 활성화
  is_signature      boolean NOT NULL DEFAULT false,
  icon_url          text,
  base_stats        jsonb NOT NULL DEFAULT '{}',    -- { atk, hp, sub_stat_type, sub_stat_val }
  passive_name      text,
  passive_desc      text,
  obtain_source     text,                           -- 독백(가챠) / 이벤트 / 상점
  status            content_status NOT NULL DEFAULT 'draft',
  publish_at        timestamptz,
  patch_version     text NOT NULL DEFAULT '1.0',
  external_key      text UNIQUE,
  source_hash       text,
  created_at        timestamptz NOT NULL DEFAULT now(),
  updated_at        timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE character_motive_recs (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  character_id      uuid NOT NULL REFERENCES characters(id) ON DELETE CASCADE,
  motive_id         uuid NOT NULL REFERENCES motives(id) ON DELETE CASCADE,
  rec_tier          text NOT NULL CHECK (rec_tier IN ('signature', 'best_alt', 'budget')),
  efficiency_pct    numeric(5,1) NOT NULL,          -- 전무 100.0 기준 상대 효율(%)
  refinement_note   text,                           -- 예: "5재련 기준"
  comment           text,
  sort_order        smallint NOT NULL DEFAULT 0,
  UNIQUE (character_id, motive_id)
);
```

> [!TIP]
> 어드민 UI 및 API에서 `character_motive_recs` 등록 시 `characters.identity = motives.identity` 여부를 자동 검사하여, 신분이 다를 경우 "고유 패시브 미발동" 경고를 띄웁니다.

### 3.3 `materials` & `character_materials` (육성 재화 & 소모량)

```sql
CREATE TABLE materials (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug              text UNIQUE NOT NULL,
  name_ko           text NOT NULL,
  aliases           text[] NOT NULL DEFAULT '{}',
  category          text NOT NULL,                  -- 'exp', 'ascension', 'skill', 'boss', 'currency', 'motive'
  rarity            smallint NOT NULL DEFAULT 3,
  icon_url          text,
  farm_location     text,                           -- 파밍 던전 / 보스명
  stamina_cost      smallint,                       -- 1회당 활력 소모
  avg_drop_per_run  numeric(6,2),                   -- 평균 드랍 수량 (활력 계산용)
  open_days         smallint[],                     -- [1,4,7] 요일 제한 있을 시
  external_key      text UNIQUE,
  created_at        timestamptz NOT NULL DEFAULT now(),
  updated_at        timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE character_materials (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  character_id      uuid NOT NULL REFERENCES characters(id) ON DELETE CASCADE,
  material_id       uuid NOT NULL REFERENCES materials(id) ON DELETE CASCADE,
  usage_type        text NOT NULL CHECK (usage_type IN ('ascension', 'skill_basic', 'skill_active', 'skill_ult', 'skill_passive')),
  stage_level       smallint NOT NULL,              -- 돌파 단계(1..6) 또는 스킬 레벨(2..10)
  quantity          integer NOT NULL CHECK (quantity > 0),
  UNIQUE (character_id, material_id, usage_type, stage_level)
);
```

### 3.4 `equipment_sets`, `epiphanies`, `catalysts` (장비 4세트 · 계시 · 촉매)

```sql
CREATE TABLE equipment_sets (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug              text UNIQUE NOT NULL,
  name_ko           text NOT NULL,
  icon_url          text,
  set_bonus_2pc     text,
  set_bonus_4pc     text NOT NULL,
  fixed_stats_info  jsonb NOT NULL DEFAULT '{}',    -- 부위별 고정 주옵션 정보
  farm_location     text,
  status            content_status NOT NULL DEFAULT 'published',
  external_key      text UNIQUE,
  created_at        timestamptz NOT NULL DEFAULT now(),
  updated_at        timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE epiphanies (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug              text UNIQUE NOT NULL,
  name_ko           text NOT NULL,
  icon_url          text,
  unique_passive    text NOT NULL,                  -- 단독 고유 패시브
  recommended_subs  text[] NOT NULL DEFAULT '{}',   -- 추가 옵션 4종 추천
  obtain_source     text,
  status            content_status NOT NULL DEFAULT 'published',
  external_key      text UNIQUE,
  created_at        timestamptz NOT NULL DEFAULT now(),
  updated_at        timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE catalysts (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug              text UNIQUE NOT NULL,
  name_ko           text NOT NULL,
  aliases           text[] NOT NULL DEFAULT '{}',
  icon_url          text,
  cost              smallint NOT NULL CHECK (cost BETWEEN 1 AND 6),  -- 1코/2코/4코 등
  element           reactor_element,                                 -- 속성 특화 시
  synergy_tags      text[] NOT NULL DEFAULT '{}',                    -- ['출혈', '트라우마', '그로기']
  effect_desc       text NOT NULL,
  status            content_status NOT NULL DEFAULT 'published',
  external_key      text UNIQUE,
  created_at        timestamptz NOT NULL DEFAULT now(),
  updated_at        timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE character_equipment_recs (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  character_id      uuid NOT NULL REFERENCES characters(id) ON DELETE CASCADE,
  equipment_set_id  uuid REFERENCES equipment_sets(id) ON DELETE SET NULL,
  epiphany_id       uuid REFERENCES epiphanies(id) ON DELETE SET NULL,
  priority_stats    text[] NOT NULL DEFAULT '{}',   -- 예: ['치명타 확률', '공격력%', '충전 효율']
  comment           text,
  sort_order        smallint NOT NULL DEFAULT 0
);
```

### 3.5 `party_presets` (고점/대체 파티 + 사이클 + 촉매 14코스트 배치)

```sql
CREATE TABLE party_presets (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug              text UNIQUE NOT NULL,
  title             text NOT NULL,                  -- 예: "신데렐라 출혈 폭딜 고점 파티"
  tier_type         party_tier_type NOT NULL,       -- biS / alternative / budget
  main_element      reactor_element,
  tags              text[] NOT NULL DEFAULT '{}',   -- ['고점', '그로기 특화', '심플모드 추천']
  members           jsonb NOT NULL,                 -- [{ slot: 1..4, character_id, role_label, alt_character_ids: [], alt_note }]
  catalyst_plan     jsonb NOT NULL DEFAULT '{}',    -- { total_cost: 14, slots: [{ slot: 1..4, catalyst_ids: [uuid, ...] }] }
  rotation_timeline jsonb NOT NULL DEFAULT '[]',    -- [{ step: 1, character_id, action, trigger_note, duration_sec }]
  pros              text[] NOT NULL DEFAULT '{}',
  cons              text[] NOT NULL DEFAULT '{}',
  summary           text,
  status            content_status NOT NULL DEFAULT 'draft',
  publish_at        timestamptz,
  patch_version     text NOT NULL DEFAULT '1.0',
  external_key      text UNIQUE,
  source_hash       text,
  created_at        timestamptz NOT NULL DEFAULT now(),
  updated_at        timestamptz NOT NULL DEFAULT now()
);
```

> [!IMPORTANT]
> `catalyst_plan` 저장 전 애플리케이션/DB 체크 로직에서 **파티 전체 촉매 코스트 합계 ≤ 14** 및 **슬롯당 최대 3개** 규칙을 강제 검증합니다.

### 3.6 `redeem_codes`, `banners`, `glossary_terms`, `property_guides`

```sql
CREATE TABLE redeem_codes (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code              text UNIQUE NOT NULL,           -- 예: 'SILVERPALACE1214'
  rewards           text NOT NULL,                  -- 보상 요약
  expires_at        timestamptz,                    -- NULL이면 무기한
  is_active         boolean NOT NULL DEFAULT true,
  source_url        text,
  created_at        timestamptz NOT NULL DEFAULT now(),
  updated_at        timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE banners (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title             text NOT NULL,
  banner_type       text NOT NULL CHECK (banner_type IN ('character', 'motive', 'beginner', 'standard')),
  featured_ids      uuid[] NOT NULL DEFAULT '{}',
  banner_image_url  text,
  starts_at         timestamptz NOT NULL,
  ends_at           timestamptz NOT NULL,
  patch_version     text NOT NULL DEFAULT '1.0',
  created_at        timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE glossary_terms (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  term_ko           text UNIQUE NOT NULL,           -- 예: '전술 습격', '촉매', '계시'
  term_en           text,
  short_desc        text NOT NULL,                  -- 인라인 툴팁용 1~2문장
  detail_desc       text,
  category          text NOT NULL DEFAULT 'combat'
);
```

### 3.7 `story_cases`, `story_nodes`, `story_clues` (추리 사건 · 분기 그래프 · 단서 마스터)

```sql
-- 1) 사건(챕터/에피소드) 마스터
CREATE TABLE story_cases (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug              text UNIQUE NOT NULL,           -- 예: 'ch1-cinderella-ball'
  chapter_code      text NOT NULL,                  -- 예: 'Main 1-1', 'Side 03'
  title             text NOT NULL,
  case_type         story_case_type NOT NULL DEFAULT 'main',
  summary           text,                           -- 스포일러 없는 사건 도입 요약
  cover_image_url   text,
  default_spoiler   boolean NOT NULL DEFAULT true,  -- 기본 스포일러 가림 여부
  sort_order        integer NOT NULL DEFAULT 0,
  status            content_status NOT NULL DEFAULT 'draft',
  publish_at        timestamptz,
  patch_version     text NOT NULL DEFAULT '1.0',
  external_key      text UNIQUE,
  source_hash       text,
  created_at        timestamptz NOT NULL DEFAULT now(),
  updated_at        timestamptz NOT NULL DEFAULT now()
);

-- 2) 스토리 분기 및 추리 노드 (트리/DAG 구조)
CREATE TABLE story_nodes (
  id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  case_id             uuid NOT NULL REFERENCES story_cases(id) ON DELETE CASCADE,
  parent_node_id      uuid REFERENCES story_nodes(id) ON DELETE SET NULL,
  node_type           story_node_type NOT NULL,     -- scene / choice / deduction / ending
  title               text NOT NULL,                -- 노드 제목 (예: "무도회장 알리바이 추궁")
  choice_label        text,                         -- 부모 노드에서 이어지는 선택지 문구
  required_clue_ids   uuid[] NOT NULL DEFAULT '{}', -- 이 추리/선택지에 필요한 단서 ID 목록
  outcome_summary     text,                         -- 선택 결과 / 추리 정답 해설
  reward_note         text,                         -- 숨겨진 보상·업적·호감도 변화 메모
  is_missable         boolean NOT NULL DEFAULT false, -- 놓치기 쉬운 분기 경고 배지
  is_spoiler          boolean NOT NULL DEFAULT true,
  layout_meta         jsonb NOT NULL DEFAULT '{}',  -- 비주얼 노드 좌표/심볼/퍼즐 슬롯 메타 { x, y, icon, badge_color, puzzle_slots }
  sort_order          integer NOT NULL DEFAULT 0,
  created_at          timestamptz NOT NULL DEFAULT now(),
  updated_at          timestamptz NOT NULL DEFAULT now()
);

-- 3) 사건별 단서 · 증거 · 증언 · 용의자 마스터
CREATE TABLE story_clues (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  case_id           uuid NOT NULL REFERENCES story_cases(id) ON DELETE CASCADE,
  title             text NOT NULL,                  -- 예: "깨진 유리구두 조각"
  clue_type         clue_type NOT NULL,             -- evidence / testimony / document / suspect
  location_hint     text,                           -- 획득 위치/조건 힌트 (비-스포일러)
  description       text NOT NULL,                  -- 단서 상세 내용
  linked_node_ids   uuid[] NOT NULL DEFAULT '{}',   -- 연관된 분기/추리 노드 ID
  icon_url          text,
  is_spoiler        boolean NOT NULL DEFAULT false,
  sort_order        integer NOT NULL DEFAULT 0,
  created_at        timestamptz NOT NULL DEFAULT now(),
  updated_at        timestamptz NOT NULL DEFAULT now()
);
```

---

## 4. B그룹: 유저 동기화 테이블 (Cloud SSO Auth / Own RLS)

```sql
-- 1) 프로필 & 권한 (auth.users와 1:1, Google/Discord/Naver 통합, 탈퇴 시 CASCADE 삭제)
CREATE TABLE profiles (
  id                uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  role              user_role NOT NULL DEFAULT 'user',
  auth_provider     text NOT NULL DEFAULT 'google', -- 'google' | 'discord' | 'naver'
  naver_id          text UNIQUE,                    -- Naver Custom OAuth 고유 식별자 매핑용
  display_name      text,
  avatar_url        text,
  preferences       jsonb NOT NULL DEFAULT '{"theme":"light"}',
  created_at        timestamptz NOT NULL DEFAULT now(),
  updated_at        timestamptz NOT NULL DEFAULT now()
);

-- 2) 내 보유 캐릭터 & 육성 목표 (기기 간 동기화)
CREATE TABLE user_roster (
  user_id           uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  character_id      uuid NOT NULL REFERENCES characters(id) ON DELETE CASCADE,
  owned             boolean NOT NULL DEFAULT true,
  constellation     smallint NOT NULL DEFAULT 0 CHECK (constellation BETWEEN 0 AND 6),
  current_level     smallint NOT NULL DEFAULT 1,
  target_level      smallint NOT NULL DEFAULT 80,
  skill_levels      jsonb NOT NULL DEFAULT '{"basic":1,"active":1,"ult":1}',
  target_skills     jsonb NOT NULL DEFAULT '{"basic":8,"active":8,"ult":8}',
  equipped_motive_id uuid REFERENCES motives(id) ON DELETE SET NULL,
  updated_at        timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, character_id)
);

-- 3) 내 보유 육성 재화량 (계산기 연동)
CREATE TABLE user_materials (
  user_id           uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  material_id       uuid NOT NULL REFERENCES materials(id) ON DELETE CASCADE,
  owned_quantity    integer NOT NULL DEFAULT 0 CHECK (owned_quantity >= 0),
  updated_at        timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, material_id)
);

-- 4) 커스텀 파티 & 촉매 14코스트 빌드 (공유 링크 지원)
CREATE TABLE user_party_builds (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id           uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  share_code        text UNIQUE NOT NULL,           -- 짧은 공유 URL ID (nanoid)
  title             text NOT NULL,
  members           jsonb NOT NULL,
  catalyst_plan     jsonb NOT NULL,
  is_public         boolean NOT NULL DEFAULT false, -- 공유 링크 활성화 여부
  updated_at        timestamptz NOT NULL DEFAULT now()
);

-- 5) 일일/주간 숙제 & 사용 완료 리딤코드
CREATE TABLE user_checklists (
  user_id           uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  checklist_key     text NOT NULL,                  -- 예: 'daily:vitality', 'weekly:boss', 'code:SILVERPALACE1214'
  completed         boolean NOT NULL DEFAULT false,
  reset_bucket      text,                           -- 예: '2026-12-14' (일일), '2026-W51' (주간), 'once' (쿠폰)
  updated_at        timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, checklist_key)
);

-- 6) 유저 스토리 분기 선택·진행 상태 (노드 단위 Upsert로 멀티 기기 충돌 방지)
CREATE TABLE user_story_node_states (
  user_id           uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  node_id           uuid NOT NULL REFERENCES story_nodes(id) ON DELETE CASCADE,
  case_id           uuid NOT NULL REFERENCES story_cases(id) ON DELETE CASCADE,
  state             text NOT NULL CHECK (state IN ('selected', 'visited', 'completed')),
  updated_at        timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, node_id)
);

-- 7) 유저 단서 획득 체크 & 단서별 개인 메모
CREATE TABLE user_clue_states (
  user_id           uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  clue_id           uuid NOT NULL REFERENCES story_clues(id) ON DELETE CASCADE,
  case_id           uuid NOT NULL REFERENCES story_cases(id) ON DELETE CASCADE,
  collected         boolean NOT NULL DEFAULT false,
  suspect_tag       text,                           -- 예: '유력 용의자', '알리바이 확인', '재조사 필요'
  personal_note     text,                           -- 해당 단서에 대한 유저의 개인 메모
  updated_at        timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, clue_id)
);

-- 8) 사건별 자유 추리 가설 노트 & 스포일러 해제 설정
CREATE TABLE user_case_notes (
  user_id           uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  case_id           uuid NOT NULL REFERENCES story_cases(id) ON DELETE CASCADE,
  hypothesis_md     text NOT NULL DEFAULT '',       -- 유저의 자유 추리 메모 (Markdown)
  spoiler_unlocked  boolean NOT NULL DEFAULT false, -- 해당 사건 스포일러 전체 해제 여부
  updated_at        timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, case_id)
);

-- 9) 자유 사건 수첩 (공략 미등록 챕터/개인 추리 보드 — 비주얼 노드 & 퍼즐 저장)
CREATE TABLE user_custom_cases (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id           uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  title             text NOT NULL,                  -- 예: "메인 2장 개인 추리 보드"
  chapter_tag       text,                           -- 예: "Main 2-1"
  nodes_json        jsonb NOT NULL DEFAULT '[]',    -- [{ id, type: 'scene'|'choice'|'puzzle'|'ending', title, icon, x, y, selected }]
  edges_json        jsonb NOT NULL DEFAULT '[]',    -- [{ id, source, target, active, label }]
  clues_json        jsonb NOT NULL DEFAULT '[]',    -- [{ id, title, tag, linked_node_id, note }]
  hypothesis_md     text NOT NULL DEFAULT '',
  created_at        timestamptz NOT NULL DEFAULT now(),
  updated_at        timestamptz NOT NULL DEFAULT now()
);
```

---

## 5. C그룹: 운영 & 자동화 테이블

```sql
-- 1) 유저 오류/개선 제보
CREATE TABLE issue_reports (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id           uuid REFERENCES profiles(id) ON DELETE SET NULL, -- 비로그인 제보도 허용
  entity_type       text NOT NULL,                  -- 'character', 'motive', 'party', 'code'
  entity_id         uuid,
  message           text NOT NULL,
  status            report_status NOT NULL DEFAULT 'open',
  admin_note        text,
  created_at        timestamptz NOT NULL DEFAULT now()
);

-- 2) 자동화 수집/파싱 실행 로그 & 검수 큐
CREATE TABLE automation_runs (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  job_type          text NOT NULL,                  -- 'redeem_sync', 'wiki_watcher', 'scheduled_publish'
  source_url        text,
  status            text NOT NULL CHECK (status IN ('success', 'pending_review', 'failed', 'noop')),
  extracted_payload jsonb,                          -- AI가 파싱한 원본 JSON + diff 요약
  error_message     text,
  created_at        timestamptz NOT NULL DEFAULT now()
);
```

---

## 6. 인덱스 및 RLS 보안 정책

### 6.1 핵심 인덱스
```sql
CREATE INDEX idx_characters_filter ON characters (status, element, role, identity);
CREATE INDEX idx_characters_aliases ON characters USING GIN (aliases);
CREATE INDEX idx_motives_identity ON motives (status, identity, rarity);
CREATE INDEX idx_party_presets_status ON party_presets (status, tier_type);
CREATE INDEX idx_redeem_codes_active ON redeem_codes (is_active, expires_at);
CREATE INDEX idx_user_party_builds_share ON user_party_builds (share_code) WHERE is_public = true;
CREATE INDEX idx_story_cases_order ON story_cases (status, case_type, sort_order);
CREATE INDEX idx_story_nodes_case ON story_nodes (case_id, parent_node_id, sort_order);
CREATE INDEX idx_story_clues_case ON story_clues (case_id, clue_type, sort_order);
CREATE INDEX idx_user_story_nodes_case ON user_story_node_states (user_id, case_id);
CREATE INDEX idx_user_clues_case ON user_clue_states (user_id, case_id);
CREATE INDEX idx_user_custom_cases_user ON user_custom_cases (user_id, updated_at DESC);
```

### 6.2 RLS (Row Level Security) 정책 요약

```sql
-- 관리자 판별 헬퍼 함수 (SECURITY DEFINER)
CREATE OR REPLACE FUNCTION is_admin()
RETURNS boolean LANGUAGE sql SECURITY DEFINER STABLE AS $$
  SELECT EXISTS (
    SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'
  );
$$;
```

| 테이블 그룹 | `SELECT` | `INSERT` / `UPDATE` / `DELETE` |
| :--- | :--- | :--- |
| **마스터 테이블** (`characters`, `motives`, `story_cases`, `story_nodes`, `story_clues` 등) | 누구나 (`status = 'published'` AND (`publish_at IS NULL` OR `publish_at <= now()`)) · 관리자는 전체 조회 | `is_admin()`만 허용 |
| **유저 동기화 테이블** (`user_roster`, `user_materials`, `user_checklists`, `user_story_node_states`, `user_clue_states`, `user_case_notes`, `user_custom_cases`) | `auth.uid() = user_id` | `auth.uid() = user_id` |
| **`user_party_builds`** | `auth.uid() = user_id` OR `is_public = true` | `auth.uid() = user_id` |
| **`profiles`** | `auth.uid() = id` OR `is_admin()` | 본인 프로필 수정 시 **`role` 컬럼 변경 차단** (트리거 또는 컬럼 제한) |
| **`issue_reports`** | `is_admin()` (본인 제보는 `auth.uid() = user_id`) | `INSERT`: 누구나 가능 (Rate Limit 적용) · `UPDATE/DELETE`: `is_admin()` |
| **`automation_runs`** | `is_admin()` | Service Role (서버/크론 전용) 또는 `is_admin()` |

> [!CAUTION]
> `profiles.role`은 일반 유저가 클라이언트 SDK로 `'admin'`으로 self-update 할 수 없도록 RLS `WITH CHECK` 조건 또는 `BEFORE UPDATE` 트리거로 반드시 잠가야 합니다. 관리자 지정은 Supabase SQL Editor에서 최초 1회 본인 계정에만 부여합니다.
