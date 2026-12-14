# 《실버 팰리스》 가이드북 웹앱 — 구현 마스터 플랜 (`PLAN.md`)

> **작성일**: 2026-12-14 | **대상 게임**: 실버 팰리스 (Silver Palace)  
> **문서 용도**: 개발 에이전트(Antigravity, Claude Code 등)가 바로 이어받아 Phase 1부터 순차 구현할 수 있도록 확정된 스펙과 체크리스트를 정리한 마스터 핸드오프 문서입니다.

---

## 1. 상세 설계 문서 인덱스

- **제품 요구사항 정의서 (PRD)**: [docs/prd.md](./docs/prd.md)
- **데이터베이스 상세 명세서 (PostgreSQL / Supabase + RLS)**: [docs/db_schema.md](./docs/db_schema.md)
- **시스템 아키텍처 & 자동화 파이프라인 설계서**: [docs/architecture.md](./docs/architecture.md)

---

## 2. 확정된 핵심 의사결정 (Do Not Change Without Approval)

| 항목 | 확정 내용 |
| :--- | :--- |
| **플랫폼** | 반응형 웹앱 (PWA, PC/모바일 동시 지원) |
| **기술 스택** | Next.js (App Router, TypeScript) · Tailwind CSS + shadcn/ui · Supabase (PostgreSQL, Auth, Storage, RLS) · Vercel |
| **UI 테마** | 트렌디·심플·산뜻한 라이트 베이스(`#FFFFFF` / `#F8FAFC`) + **Soft Violet & Indigo** (`#6366F1` / `#8B5CF6`) 포인트 · 모던 슬레이트 다크 모드 토글 · Pretendard + `tabular-nums` |
| **인증 / 동기화** | **Cloud SSO 전용** (`Google`, `Discord` 네이티브 + `Naver` 커스텀 OAuth `/api/auth/naver` → Supabase Auth 세션 통합). 자체 회원가입 없음. 비로그인 `localStorage` → 로그인 시 병합 모달 → 항목 단위 Upsert 실시간 동기화 |
| **운영 / 보안** | 1인 관리자 전용 `/admin` (Next.js Middleware + Supabase RLS `is_admin()` 이중 검증) · 마스터 데이터는 Next.js ISR + On-demand Revalidation으로 서빙 |
| **자동화 정책** | 트랙 A(예약 공개, 만료 처리, 확정 리딤코드) = 100% 무인 · 트랙 B(신캐·무기·파티·사건) = **AI 자동 적재 + Discord 1클릭 승인** |
| **추리 수첩 UX** | **단순 텍스트 버튼 배제** — 비주얼 노드 + 단서 퍼즐 슬롯 결합 인터랙션 + 선택 경로 빛 흐름 애니메이션(PC: `React Flow`, 모바일: 세로 비주얼 플로우) + 스포일러 방어 모드 + **자유 사건 수첩** 포함 |
| **구현 순서** | **Phase 1 → Phase 5 순차 빌드** |

---

## 3. 단계별 실행 체크리스트

### Phase 1 — 기반 구축 (Project Bootstrap & Auth) ✅ 코드 완료 (2026-12-14)
- [x] Next.js (App Router, TypeScript, Tailwind CSS, ESLint) 프로젝트 초기화 및 PWA(`manifest.json`) 설정
- [x] Soft Violet & Indigo 디자인 토큰, Pretendard 폰트, 라이트/다크 테마 토글, 반응형 레이아웃(모바일 하단 5탭 + PC 사이드바) 구성
- [x] `supabase/migrations/` 작성 (`docs/db_schema.md` 기준 Enum, 마스터/유저/운영 테이블, 인덱스, `is_admin()` 및 전체 RLS 정책, `auth.users` → `profiles` 자동 생성 및 `role` 변경 차단 트리거)
- [x] Supabase 클라이언트/서버/미들웨어 구성 + **Google · Discord · Naver(Custom OAuth)** SSO 로그인 & 회원 탈퇴(`CASCADE`) 연동
- [x] **검증**: `npm run typecheck`, `npm run lint`, `npm run build` 통과 · `/admin` 비인가 차단(env 미설정/비로그인) 확인 · SQL 40개 시나리오 PGlite 통과
- [x] **실 환경 검증 (부분)**: 원격 마이그레이션 0001~0007 적용, Google SSO 실제 로그인, 관리자 지정 후 `/admin` 진입 확인 (사용자 확인 2026-12-14)
- [ ] **실 환경 잔여**: Discord · Naver 실제 로그인/로그아웃, 회원 탈퇴 CASCADE

#### Phase 1 구현 메모 (다음 에이전트 인계)
- **Next.js 16.5 / Cache Components 기본 활성화**: `middleware.ts` 대신 `src/proxy.ts`. 쿠키·세션을 읽는 컴포넌트(`getCurrentUser()` 호출부)는 반드시 `<Suspense>` 안에 둘 것. env 체크로 조기 반환하는 GET Route Handler는 `await connection()`으로 정적 프리렌더를 막을 것.
- **PWA**: `public/manifest.json` 대신 `src/app/manifest.ts`(`/manifest.webmanifest`), 아이콘은 `src/app/icons/*/route.tsx`에서 `next/og`로 생성. Service Worker·오프라인 캐시는 미구현(Phase 3 이후).
- **인가 3중 방어**: `proxy.ts`(`/admin/*`만 차단, env 미설정 시에도 Fail-Closed) → `admin/layout.tsx` 서버 재확인 → DB RLS `is_admin()`. `/my`는 비로그인 공개(로그인 유도 UI).
- **Naver**: 기존 유저 조회는 `profiles.naver_id`로만 함. 신규 유저는 항상 합성 이메일 `naver_<id>@naver.oauth.local`(`email_confirm: true`)로 만들고, `app_metadata.auth_provider/naver_id`를 저장함 → `generateLink(magiclink)` + `verifyOtp`로 세션을 발급함. 트리거는 `raw_app_meta_data`만 신뢰함.
- **DB 트리거**: `validate_catalyst_plan()`은 빈 `{}`를 허용함. 중복을 포함해 `unnest + LEFT JOIN catalysts`로 합산하고, 슬롯당 3개·전체 14코스트를 넘지 않는지 검증한 뒤 `total_cost`를 정규화함. `set_updated_at`은 마스터 11개, `profiles`, `user_*` 8개에 부착함.
- **DB 타입**: `src/types/database.ts`는 수동 작성본이므로 프로젝트 연결 후 `supabase gen types`로 교체할 것.
- **Phase 3 참고**: 비로그인 `issue_reports` INSERT는 SELECT 권한이 없으므로 `.insert()` 후 `.select()`를 붙이지 말 것.

### Phase 2 — 1인 관리자 페이지 (`/admin`) ✅ 코드 완료 (2026-12-14, 브랜치 `feat/phase-2-admin`)
- [x] 관리자 대시보드(검수 대기 큐 7개 테이블 + `automation_runs`, 미처리 오류 제보, 예약 공개 현황)
- [x] 마스터 데이터 CRUD: 캐릭터(+동기 카드 추천·신분 불일치 경고 배지 / 장비·계시 추천 / 육성 재화 매핑) / 동기 카드 / 육성 재화 / 장비·계시·촉매 / 파티 프리셋(4인 슬롯 · 촉매 14코스트 실시간 게이지 · 퀵스왑 타임라인) / 사건·단서·스토리 분기 트리 / 리딤코드 / 배너 / **용어사전** / 오류 제보 처리함
- [x] JSON 일괄 임포트(Dry-run 검증 → FK 순서 Upsert, `story_nodes` 2-pass)/익스포트 + 클라이언트 WebP 압축 이미지 업로더
- [x] `assets` Storage 버킷 + RLS 마이그레이션(`20261215000001_storage_assets.sql`) — **원격 적용 완료**
- [x] 저장·공개 시 `updateTag` 자동 호출 + `/api/revalidate`(외부 웹훅, SHA-256 상수 시간 비교) On-demand 캐시 무효화
- [x] **검증**: `typecheck` / `lint` / `build` 통과 · 로직 단위 테스트 24건(촉매 경계값, 트리 사이클, slug 정규화, Zod) · `/api/revalidate` 401/400/405/200 · 비로그인 `/admin/*`·익스포트 307 차단
- [ ] **실 환경 잔여 검증 (사용자)**: 관리자 브라우저 CRUD 일주(캐릭터→카드 추천 경고→파티 게이지→사건 트리→공개), 이미지 업로드, 비관리자 계정의 Storage/마스터 쓰기 거부, Vercel에 `REVALIDATE_SECRET` 설정

#### Phase 2 구현 메모 (다음 에이전트 인계)
- **쓰기 파이프라인**: 모든 어드민 Server Action은 `runAdminMutation()`(`src/lib/admin/mutation.ts`)을 거친다 → `requireAdmin()`(세션 role + DB `is_admin()` RPC) → Zod → RLS 클라이언트로 쓰기(Service Role 미사용) → `invalidateTags()`(`updateTag`). Postgres 에러는 `pgErrorMessage()`로 한국어 매핑.
- **캐시 태그 규약** (`src/lib/cache-tags.ts`): 컬렉션 `home·characters·motives·materials·gear·parties·cases·codes·banners·glossary` + 엔티티 `character:/party:/case:<slug>`. **Phase 3 공개 페이지는 `"use cache"` + `cacheTag`로 자신의 엔티티 태그와 표시하는 연관 데이터의 컬렉션 태그를 모두 부착할 것** (예: 캐릭터 상세 = `character:<slug>`, `motives`, `materials`, `gear`). slug 변경·삭제 시 이전 slug 태그도 무효화된다.
- **예약 공개**: RLS가 `publish_at <= now()`에 공개 조회를 허용하지만, 이미 캐시된 페이지 갱신은 Phase 5 크론이 `/api/revalidate`를 호출해야 한다.
- **이미지**: DB에는 `assets` 버킷 상대 경로(`{folder}/{ascii-slug}-{ts}.webp`) 저장 → `assetUrl()`로 `NEXT_PUBLIC_ASSET_BASE_URL`과 결합. 업로드는 브라우저 클라이언트(관리자 세션) → Storage RLS. 교체 시 이전 파일은 삭제하지 않음(고아 파일 정리는 후속 과제).
- **임포트**: 포맷 `{ format: "silver-palace-backup", version: 1, tables: {...} }`(익스포트와 동일). id 있으면 id, 없으면 자연키(slug/code/term_ko/복합 UNIQUE) Upsert. **트랜잭션 아님** — 테이블 단위 순차 반영이므로 실패 시 앞선 테이블은 반영됨(필요 시 Postgres RPC로 원자화). Server Action body 한도 10MB(`next.config.ts`).
- **JSON 컬럼 편집**: 캐릭터 `skills/constellations/synergy_guide/base_stats` 등은 템플릿 + JSON 텍스트 편집(느슨한 Zod 스키마). 구조화 에디터는 Phase 3 공개 UI 확정 후 고도화.
- **사건 트리 에디터**: 들여쓰기 트리 + 다이얼로그. 부모 변경 시 클라이언트·서버 모두 `wouldCreateCycle()` 검사, 노드/단서 삭제 시 상대 배열(`linked_node_ids`/`required_clue_ids`)에서 자동 제거. `layout_meta`(좌표)는 Phase 4 React Flow 캔버스에서 편집.
- **shadcn 추가**: input, textarea, label, tabs, dialog, switch. 폼 select는 FormData 호환을 위해 `NativeSelect` 사용.

### Phase 3 — 핵심 가이드북 (초안 5대 기능 + 기본 리텐션) ✅ 코드 완료 (2026-12-14, 브랜치 `feat/phase-3-guidebook`)
- [x] 홈 대시보드: 활성 리딤코드 원클릭 복사 + `localStorage` "사용 완료" 숨김 + 만료 배지, 픽업 배너 카운트다운(`tabular-nums`), 허브 카드, 기준 패치 버전 표기
- [x] 캐릭터 도감(7속성·4역할군·6신분·희귀도 다중 필터, 이름/영문명/별칭 통합 검색) 및 상세 5탭(개요·스킬·시너지·돌파표 / 동기 카드 효율 바·신분 불일치 경고 / 장비·계시·우선 스탯 / 육성 재화 구간별·총합 / 추천 파티 — 메인 편성 + `대체 가능` 배지)
- [x] 추천 파티(고점·대체·가성비 + 속성 필터), 상세(4인 슬롯·대체 캐릭터, 촉매 14코스트 게이지, 퀵스왑 로테이션 타임라인, 장단점)
- [x] 동기 카드 도감(`/motives`), 장비·계시·촉매·용어사전(`/guides`)
- [x] 고유 용어 인라인 툴팁, 오류 제보 모달(`issue_reports` INSERT), `Cmd/Ctrl+K` 통합 검색, 동적 메타데이터 + OG 이미지
- [x] 이미지 `null` 폴백 비주얼(`EntityArt`): 속성 파스텔 그라데이션 + 이니셜 + 역할/신분 심볼
- [x] **검증**: `typecheck` / `lint` / `build` 통과 · 프로덕션 서버에서 공개 라우트 200, OG PNG(1200×630, 한글) 확인, `character:<slug>` 태그 무효화 시 재생성 확인
- [x] 개인정보 처리방침·면책 푸터는 Phase 1에서 이미 제공
- [ ] **실 환경 잔여 검증 (사용자)**: 제보 모달 실제 INSERT(비로그인/로그인) 1건, 모바일 실기기·다크 모드 육안 확인, Vercel 배포 후 OG 폰트 로딩 확인, `/admin` 저장 후 공개 페이지 즉시 반영

#### Phase 3 구현 메모 (다음 에이전트 인계)
- **데이터 계층**: `src/lib/data/queries.ts`의 모든 조회가 `"use cache"` + `cacheTag`(규약: `cache-tags.ts`) + `cacheLife`. 쿠키를 읽지 않는 `createPublicClient()`(anon)를 쓰므로 로그인 상태(`UserMenu`)만 `<Suspense>` 안에서 동적이다. 쿼리 오류는 throw해 빈 결과가 캐시되지 않게 했고, Supabase env가 없을 때만 빈 결과를 반환한다. 새 공개 쿼리를 추가하면 표시하는 연관 데이터의 컬렉션 태그를 모두 붙일 것.
- **시간 의존 UI**: 홈 데이터는 5분 revalidate이며 만료/진행 판정은 클라이언트(`src/lib/use-now.ts`, 서버·첫 렌더는 `null`)에서 수행한다. 만료된 코드는 캐시가 갱신되기 전에도 클라이언트에서 숨겨진다.
- **JSON 컬럼**: `src/lib/data/parse.ts`가 어드민 자유 편집 JSON을 방어적으로 파싱한다(누락/타입 오류는 기본값).
- **EntityArt**: 이미지(`assetUrl`)가 있으면 폴백 위에 `<img>`를 덮고, 로드 실패 시 스스로 제거되어 폴백이 보인다. 신분 톤은 `symbols.ts`의 `IDENTITY_TONE`(기존 속성 토큰 재사용).
- **속성 라벨**: `REACTOR_ELEMENTS`는 `연소 (Ignis)` 형식의 한글 병기(`label`)와 `short`(`연소`)를 가진다. 어드민 셀렉트에도 동일 적용.
- **OG 이미지**: Satori는 woff2 미지원이므로 `pretendard/dist/public/static/alternative/*.ttf`를 읽는다(`src/lib/og/render.tsx`, `outputFileTracingIncludes`로 번들 포함). `generateStaticParams`로 상세 라우트를 사전 생성한다.
- **알려진 동작**: 존재하지 않는 slug는 not-found UI + `noindex`로 렌더되지만, 스트리밍 특성상 HTTP 상태는 200이다(Cache Components).
- **제보**: `submitIssueReport` Server Action — Zod, 허니팟, 60초 쿨다운 + 동일 내용 중복 차단(HttpOnly 쿠키), `.insert()` 후 `.select()` 없음. IP 기반 Rate Limit은 미구현(Phase 5 이후 고려).
- **미구현/후속**: Service Worker·오프라인 캐시, 도감 필터 URL 동기화.

### Phase 4 — 《실버 팰리스》 특화 & 기기 간 동기화 유틸리티 ✅ 코드 완료 (2026-12-14, 브랜치 `feat/phase-4-sync-and-caseboard`)
- [x] **비주얼 추리 수첩 & 스토리 분기 트래커** (`/cases`, `/cases/[slug]`):
  - 비주얼 노드(장면/분기/퍼즐/엔딩) + 선택 경로 바이올렛→인디고 흐르는 엣지(미탐색은 연한 점선), 이전에 탐색한 분기는 `탐색함`으로 유지
  - 단서 퍼즐 슬롯 결합 인터랙션 + 스포일러 방어 쉴드(도달 노드 자동 해제 · 전체 보기 토글) + 단서/가설 메모 동기화
- [x] **자유 사건 수첩** (`/cases/notebook`): 노드·연결선·단서 칩·가설 메모 편집, `user_custom_cases` 동기화
- [x] **촉매 14코스트 시뮬레이터** (`/parties/builder`) + 공유 URL(`/parties/share/[shareCode]`) & PNG 요약 카드(`/api/party-card`)
- [x] **육성 재화 & 활력 계산기**(`/calculator`), **내 보유 캐릭터 기반 파티 필터**(`/parties`), **일일/주간 숙제**(`/my`, 홈)
- [x] 비로그인 `localStorage` ↔ Cloud SSO 병합 모달 + `visibilitychange` 재동기화 (삭제 반영 · 계정 격리 포함)
- [x] **검증**: `typecheck` / `lint` / `build` 통과 · `npm test`(node:test) 단위 24건(동기화 병합·삭제 반영·탈퇴 초기화, KST 리셋 버킷, 재화·활력 계산, 분기 강등/퍼즐 해금/스포일러, 촉매 14코스트, 내 박스 매칭) · 프로덕션 서버에서 라우트 200 · PNG 카드(1200×630, 한글) · PC/모바일 보드 헤드리스 캡처
- [ ] **실 환경 잔여 검증 (사용자)**: 로그인 후 병합 모달 3택 동작, PC↔모바일 동시 수정·삭제 반영(두 기기), 공유 URL(공개 토글 → 비로그인 브라우저로 열기), 회원 탈퇴 후 localStorage 초기화, 라이트/다크 육안 확인, Vercel에서 `/api/party-card` 폰트 로딩

#### Phase 4 구현 메모 (다음 에이전트 인계)
- **동기화 구조** (`src/lib/sync/`): `merge.ts`(순수 병합: 최초 연결 `mergeItems` 3정책 / 재동기화 `pullMerge`), `collections.ts`(8개 컬렉션 ↔ 테이블 매핑, 항목 키 = PK), `store.ts`(localStorage `sp:sync:v1:<collection>` = `{v,t,d?,s?}` + 메타 `sp:sync:v1:meta.linkedUserId`), `engine.ts`(연결·업로드·재동기화), `status.ts`/`hooks.ts`. UI는 `src/components/sync/`(Provider·병합 모달·인디케이터)이며 `(public)/layout.tsx`에 마운트.
- **낙관적 쓰기**: `setItem`은 즉시 로컬 반영 후 컬렉션별 디바운스(메모류 500ms)로 항목 단위 upsert. `s !== true`인 항목이 곧 업로드 대기 큐(별도 큐 저장 없음). 실패 시 롤백 대신 로컬 보관 + 토스트 + 8초 재시도, 제약 위반(SQLSTATE 22/23/42)만 항목별로 격리해 되돌린다.
- **삭제 반영**: `nodeStates`·`clueStates`·`customCases`·`partyBuilds`는 `deletable`. 동기화된 적 있는 항목을 지우면 tombstone(`d`)을 남겨 클라우드에서도 삭제하고, 재동기화(`visibilitychange`/online)는 **전체 조회 후 ID 대조**로 다른 기기에서 삭제된 항목을 로컬에서도 제거한다. 나머지 컬렉션은 삭제하지 않는다(플래그 갱신).
- **계정 격리**: 최초 연결 시 `linkedUserId` 저장. 다른 계정이 로그인하면 이전 계정의 로컬 캐시를 비우고 시작(로그아웃 시에는 캐시 유지). 회원 탈퇴 성공 시 `resetAfterAccountDeletion()`이 `sp:sync:v1:*`와 레거시 `sp:codes:used`를 삭제한다.
- **LWW 한계**: DB 트리거가 `updated_at`을 서버 시각으로 덮어쓰므로 항목 단위 "마지막 저장 우선". 자유 수첩은 케이스 단위(nodes/edges/clues 통째).
- **분기 상태 모델** (`src/lib/caseboard/logic.ts`): `selected`=현재 활성 경로, `visited`=이전에 탐색했으나 비활성, `completed`=엔딩 수집(영구). 다른 형제를 고르면 형제 가지의 `selected`만 `visited`로 강등하며 기록은 지우지 않는다. 활성 경로는 `selected` 우선, 없으면 가장 최근 `completed`로 계산. 접근 규칙: 부모가 한 번이라도 도달 → 선택 가능, 퍼즐 노드는 `required_clue_ids`를 모두 획득해야 선택 가능. 스포일러: 도달/전체 보기 전에는 제목 블러, 결과·보상은 도달 후에만 표시. 모든 카드 겹침은 `resolveOverlaps`로 보정.
- **React Flow**: `@xyflow/react` **v13**은 다크 모드 prop이 `forceColorMode`(`colorMode`가 아님)이고 `onNodesChange`는 `NodeChangeset`(`.toArray()`)를 받는다. 엣지 그라데이션은 `gradientUnits="userSpaceOnUse"` + 실제 좌표(수직선 bounding box 폭 0 → 투명 방지). `/cases*`에서만 `next/dynamic`(ssr:false)로 로드. 모바일은 `matchMedia` 단일 마운트(세로 플로우 + 하단 단서 트레이).
- **리셋 가정(확정 필요)**: 일일 04:00 KST, 주간 월요일 04:00 KST — `src/lib/time/reset.ts`의 `RESET_HOUR_KST`와 `constants/game.ts`의 `CHECKLIST_ITEMS`만 수정하면 된다. 숙제 완료는 `reset_bucket`이 현재 버킷과 같을 때만 유효(서버 쓰기 없이 자동 리셋).
- **계산기 가정(확정 필요)**: DB에 레벨 경험치 테이블이 없어 경험치 재화는 제외. 레벨→돌파 단계 임계값은 `calc/materials.ts`의 `ASCENSION_LEVEL_CAPS`(가정), 스킬은 `character_materials.stage_level` 구간 `(현재, 목표]`. 활력 = `ceil(부족/avg_drop_per_run) × stamina_cost`(드랍 정보 없는 재화는 합계 제외).
- **빌더/공유**: 초안은 `sp:builder:draft`(동기화 안 함), 저장하면 `partyBuilds` 컬렉션에 기록. 공유는 로그인 + 서버 반영(`s===true`) 후 URL 복사. 공유 조회는 `getSharedBuild`(anon, RLS `is_public`, 캐시 30초). PNG는 무상태 `/api/party-card?t=&c=slug×4&k=슬롯별 촉매 slug(,)를 '.'로 구분`이며 서버가 DB 기준으로 재검증(4인·슬롯당 3개·14코스트)한다.
- **테스트**: `npm test` = `node --test`(+`scripts/test-loader.mjs`로 `@/` 별칭 해석). 순수 모듈은 `@/` 없이도, 있어도 동작하며 러너 의존성을 추가하지 않았다.
- **빌드 주의**: `app/(public)/layout.tsx`의 `Sidebar`/`BottomTabBar`(`usePathname`)는 동적 파라미터 라우트(`/parties/share/[shareCode]`) 프리렌더 때문에 `<Suspense>`로 감쌌다.

### Phase 5 — 자동화 파이프라인 ✅ 코드 완료 (2026-12-14, 브랜치 `feat/phase-5-automation`)
- [x] GitHub Actions 크론 워크플로우(`.github/workflows/sync-game-data.yml`): 매시 정각 트랙 A, 6시간마다 트랙 B, `workflow_dispatch`(mode · dry-run 선택). `SITE_URL` / `AUTOMATION_SECRET` secrets로 `/api/automation/run` 호출
- [x] `POST /api/automation/run`: `AUTOMATION_SECRET`(Bearer 또는 `x-automation-secret`) SHA-256 + `timingSafeEqual` 검증(미설정 503 · 불일치 401 · 잘못된 mode/JSON 400), `mode` = `scheduled` | `watch` | `all`, 선택 `dryRun`. 모든 실행을 Service Role로 `automation_runs`에 기록
- [x] 트랙 A(`track-a.ts`): 만료 리딤코드 `is_active=false` + `codes`/`home` 무효화, 예약 공개 도래분(`characters`·`motives`·`party_presets`·`story_cases`) 관련 태그 `revalidateTag(tag, { expire: 0 })`
- [x] 트랙 B(`track-b.ts`): 본문 정규화 → SHA-256 해시 비교(같으면 `noop`, LLM 0회) → Gemini REST(`responseMimeType: application/json` + `responseSchema`) → 기존 `ROW_SCHEMAS`(+촉매 슬롯 3개·합계 14, 분기 트리 순환 금지) 검증 → 필드별 Diff와 함께 `pending_review` 적재 → Discord Embed 알림(Webhook 미설정 시 스킵)
- [x] `/admin/review`(대기 목록 · 실행 이력) · `/admin/review/[id]`(필드별 Diff 뷰어 · 거부 항목/경고) + 1클릭 Server Action(`승인 & 즉시 공개` / `예약 공개로 승인` / `반려`), 대시보드 "자동화 검수 대기" 카드
- [x] `.env.example`(`AUTOMATION_SECRET` · `GEMINI_API_KEY` · `GEMINI_MODEL` · `AUTOMATION_DRY_RUN`) · README 배포/자동화 가이드
- [x] **검증**: `typecheck` / `lint` / `build` 통과 · `npm test` 46건(기존 24 + 자동화 22: 해시 변경 감지·noop, Diff, Zod 거부(촉매 15코스트·슬롯 4개·신분·순환), 시크릿 상수시간 검증, Discord Embed 한도, Gemini 요청/응답/재시도, 승인 payload 재검증, 트랙 A/B 파이프라인) · 프로덕션 서버에서 503/401/400/405, dry-run 200(DB 읽기 전용), 비로그인 `/admin/review` 307
- [ ] **실 환경 잔여 (사용자)**: ① `sources.ts`에 실제 소스 URL을 채우고 `enabled: true` ② Vercel에 `AUTOMATION_SECRET`/`GEMINI_API_KEY`/`DISCORD_WEBHOOK_URL`, GitHub Secrets에 `SITE_URL`/`AUTOMATION_SECRET` 등록 ③ dry-run → 실제 실행으로 `pending_review` 적재와 Discord 알림 확인 ④ 관리자 브라우저에서 `/admin/review/[id]` 승인·예약 승인·반려 일주 및 공개 페이지 반영 확인(실 DB 쓰기라 미실행)

#### Phase 5 구현 메모 (다음 에이전트 인계)
- **구조** (`src/lib/automation/`): `secret.ts` · `hash.ts` · `diff.ts` · `tags.ts` · `sources.ts`(소스 목록, 기본 전부 `enabled:false`) · `schema.ts`(LLM 스키마) · `gemini.ts`(REST, SDK 없음) · `resolve.ts`(slug/key → UUID, Zod 검증, Diff) · `track-a.ts` / `track-b.ts`(의존성 주입으로 테스트) · `store.ts`(Supabase 구현 + 인메모리 대체) · `discord.ts` · `apply.ts`(승인 반영) · `run.ts`(모드 분기, 트랙별 예외 격리).
- **해시 보관**: 별도 컬럼 없이 `automation_runs.extracted_payload.source_hash`에 저장하고 소스 URL별 "가장 최근 비-failed 실행"의 해시와 비교한다. `failed`(키 미설정·검증 전부 실패·fetch 오류)는 해시를 확정하지 않아 다음 실행에서 재시도된다. 반려도 해시는 확정되어(상태 `success`) 같은 본문은 다시 알림되지 않는다.
- **LLM 추출 범위**: UUID 없이 표현되는 테이블(캐릭터·동기 카드·재화·장비·계시·촉매·용어·리딤코드) + slug 참조 `party_presets` + **신규** `story_cases`(노드·단서는 임시 key로 받아 UUID 부여, 기존 slug는 거부). 배너·추천 매핑 테이블(`character_*`)은 미지원. 기존 행은 `{...기존, ...추출}`로 병합하므로 LLM이 생략한 필드는 유지되고 Diff에는 바뀐 필드만 나온다.
- **승인 흐름**: Server Action이 `requireAdmin()` → 실행 기록(대기 상태 확인) → 저장된 payload를 `ROW_SCHEMAS`로 **재검증** → RLS 클라이언트(관리자 세션)로 FK 순서 Upsert(`story_nodes` 2-pass) → `updateTag` → 실행 상태 `success` + `payload.decision`. 즉시 공개는 `status='published', publish_at=null`, 예약은 지정 시각(미래만 허용). 트랙 A 크론이 예약 시각 도래 후 최대 1시간 안에 캐시를 갱신한다.
- **트랙 A 점검 시각**: `scheduled_publish` 실행의 `payload.checked_until`을 다음 실행의 시작점으로 쓴다(없으면 24시간 전). 매 실행이 `noop`으로도 기록되므로 `automation_runs`는 시간당 1행씩 늘어난다(필요 시 정리 크론 추가). 배너는 `is_active`가 없어 서버 정리 대상이 아니며 홈에서 클라이언트가 만료를 숨긴다.
- **dry-run**: 요청 `dryRun:true` 또는 env `AUTOMATION_DRY_RUN=true`. DB 쓰기·캐시 무효화·Discord 전송을 모두 건너뛰고(소스 fetch와 LLM 호출은 수행) 결과만 반환한다.
- **미구현/후속**: 소스별 파서 튜닝(실제 사이트 구조 확정 후), 확정 리딤코드 "무검수 자동 등록"(현재는 안전하게 검수 큐를 거침 — 소스를 신뢰하면 `redeem_codes`만 자동 승인하도록 확장 가능), `automation_runs` 보관 기간 정리, Service Worker·오프라인 캐시, 도감 필터 URL 동기화.

---

## 4. 작업 시 준수 사항 (`mass/AGENTS.md`)

- 모든 문서·커밋·리뷰 설명은 한국어로 작성합니다.
- 대규모 병렬 작업이나 리팩터링은 `git worktree`로 격리합니다.
- 각 Phase 완료 시 반드시 타입체크, 린트, 빌드 및 핵심 기능 검증을 수행합니다.
- 소스코드·`node_modules`·빌드 산출물은 절대 Obsidian 볼트로 복사하지 않습니다.
