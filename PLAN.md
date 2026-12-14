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
- [ ] **실 환경 검증 (Supabase 프로젝트 연결 후)**: 마이그레이션 적용, 3종 SSO 실제 로그인/로그아웃, 관리자 지정 후 `/admin` 접근, 회원 탈퇴 CASCADE

#### Phase 1 구현 메모 (다음 에이전트 인계)
- **Next.js 16.5 / Cache Components 기본 활성화**: `middleware.ts` 대신 `src/proxy.ts`. 쿠키·세션을 읽는 컴포넌트(`getCurrentUser()` 호출부)는 반드시 `<Suspense>` 안에 둘 것. env 체크로 조기 반환하는 GET Route Handler는 `await connection()`으로 정적 프리렌더를 막을 것.
- **PWA**: `public/manifest.json` 대신 `src/app/manifest.ts`(`/manifest.webmanifest`), 아이콘은 `src/app/icons/*/route.tsx`에서 `next/og`로 생성. Service Worker·오프라인 캐시는 미구현(Phase 3 이후).
- **인가 3중 방어**: `proxy.ts`(`/admin/*`만 차단, env 미설정 시에도 Fail-Closed) → `admin/layout.tsx` 서버 재확인 → DB RLS `is_admin()`. `/my`는 비로그인 공개(로그인 유도 UI).
- **Naver**: 기존 유저 조회는 `profiles.naver_id`로만 함. 신규 유저는 항상 합성 이메일 `naver_<id>@naver.oauth.local`(`email_confirm: true`)로 만들고, `app_metadata.auth_provider/naver_id`를 저장함 → `generateLink(magiclink)` + `verifyOtp`로 세션을 발급함. 트리거는 `raw_app_meta_data`만 신뢰함.
- **DB 트리거**: `validate_catalyst_plan()`은 빈 `{}`를 허용함. 중복을 포함해 `unnest + LEFT JOIN catalysts`로 합산하고, 슬롯당 3개·전체 14코스트를 넘지 않는지 검증한 뒤 `total_cost`를 정규화함. `set_updated_at`은 마스터 11개, `profiles`, `user_*` 8개에 부착함.
- **DB 타입**: `src/types/database.ts`는 수동 작성본이므로 프로젝트 연결 후 `supabase gen types`로 교체할 것.
- **Phase 3 참고**: 비로그인 `issue_reports` INSERT는 SELECT 권한이 없으므로 `.insert()` 후 `.select()`를 붙이지 말 것.

### Phase 2 — 1인 관리자 페이지 (`/admin`)
- [ ] 관리자 대시보드(검수 대기 큐, 오류 제보 목록, 예약 공개 현황)
- [ ] 마스터 데이터 CRUD: 캐릭터 / 동기 카드(신분 6종 매칭 경고 포함) / 육성 재화 / 장비·계시·촉매 / 파티 프리셋(촉매 14코스트 검증) / 사건·단서·스토리 분기 트리 / 리딤코드 / 배너
- [ ] JSON 일괄 임포트/익스포트 + 클라이언트 WebP 압축 이미지 업로더
- [ ] 저장·공개 시 `/api/revalidate` 기반 On-demand ISR 캐시 무효화 연동
- [ ] **검증**: 어드민 CRUD 및 비관리자 쓰기 차단(RLS) 테스트, `typecheck` / `build`

### Phase 3 — 핵심 가이드북 (초안 5대 기능 + 기본 리텐션)
- [ ] 홈 대시보드: 활성 리딤코드 원클릭 복사, 픽업 배너 카운트다운
- [ ] 캐릭터 도감(7속성·4역할군·6신분·별칭 검색) 및 상세 5탭(스킬/시너지 타임라인·돌파표, 전무/대체무기 효율 비교, 장비/계시/촉매, 육성 재화표, 추천 파티)
- [ ] 추천 파티 조합(고점/대체 파티 + 퀵스왑 로테이션 타임라인)
- [ ] 고유 용어 인라인 툴팁, 오류 제보 모달, 동적 OG 메타데이터, 개인정보 처리방침 및 비공식 팬사이트 면책 푸터
- [ ] **검증**: 모바일/PC 반응형 확인, ISR 캐시 및 Revalidation 동작 확인, `typecheck` / `build`

### Phase 4 — 《실버 팰리스》 특화 & 기기 간 동기화 유틸리티
- [ ] **비주얼 추리 수첩 & 스토리 분기 트래커** (`/cases/[slug]`):
  - 비주얼 노드(장면/분기/퍼즐/엔딩) + 선택 경로 바이올렛-인디고 애니메이션 흐름
  - 단서 퍼즐 슬롯 결합 인터랙션 + 스포일러 방어 쉴드 + 단서/가설 메모 실시간 동기화
- [ ] **자유 사건 수첩** (`/cases/notebook`): 유저가 직접 비주얼 노드·퍼즐·분기를 구성하고 저장/동기화
- [ ] **촉매 14코스트 시뮬레이터** + 공유 URL & PNG 요약 카드 다운로드
- [ ] **육성 재화 & 활력 계산기**, **내 보유 캐릭터 기반 파티 필터**, **일일/주간 숙제 체크리스트**
- [ ] 비로그인 `localStorage` ↔ Cloud SSO 최초 로그인 병합 모달 + `visibilitychange` 재동기화
- [ ] **검증**: PC↔모바일 동시 수정 충돌 없음 검증, 퍼즐/촉매 검증 단위 테스트, `typecheck` / `build`

### Phase 5 — 자동화 파이프라인
- [ ] GitHub Actions 크론 워크플로우(`.github/workflows/sync-game-data.yml`) 구축
- [ ] 트랙 A: 예약 공개(`publish_at`) 자동 활성화 + 만료 리딤코드/배너 정리 + 확정 리딤코드 자동 등록
- [ ] 트랙 B: 소스 해시(`source_hash`) 변경 감지 → LLM Structured Output JSON 파서 → Zod 규칙 검증(신분 6종, 촉매 ≤ 14) → `pending_review` 적재 → Discord Webhook 알림
- [ ] `/admin/review/[id]` Diff 뷰어 및 1클릭 승인 → 즉시 공개 + `revalidateTag`
- [ ] **검증**: Dry-run 파이프라인 테스트, 잘못된 JSON/코스트 초과 입력 차단 테스트

---

## 4. 작업 시 준수 사항 (`mass/AGENTS.md`)

- 모든 문서·커밋·리뷰 설명은 한국어로 작성합니다.
- 대규모 병렬 작업이나 리팩터링은 `git worktree`로 격리합니다.
- 각 Phase 완료 시 반드시 타입체크, 린트, 빌드 및 핵심 기능 검증을 수행합니다.
- 소스코드·`node_modules`·빌드 산출물은 절대 Obsidian 볼트로 복사하지 않습니다.
