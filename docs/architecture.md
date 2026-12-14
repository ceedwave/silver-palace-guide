# 《실버 팰리스》 가이드북 — 시스템 아키텍처 & 자동화 설계서

> **스택**: Next.js (App Router, TypeScript) · Tailwind CSS + shadcn/ui · Supabase (PostgreSQL, Auth, Storage) · Vercel  
> **핵심 목표**: 저비용·고성능 트래픽 방어(ISR) · Cloud SSO 기반 멀티 기기 동기화 · 1인 무관리/저관리 자동화

---

## 1. 전체 시스템 아키텍처

```mermaid
flowchart TD
    subgraph Client["클라이언트 (PWA: 모바일 / PC)"]
        UI["Next.js Web App\n(Soft Violet & Indigo 테마)"]
        LS["localStorage\n(비로그인 임시 저장 & 오프라인 캐시)"]
    end

    subgraph Edge["Vercel Edge / Next.js Server"]
        MW["Middleware\n(SSO 세션 검증 & /admin 접근 차단)"]
        ISR["ISR 캐시 계층\n(마스터 데이터 정적 서빙)"]
        API["Route Handlers / Server Actions\n(Admin CRUD + On-demand Revalidate)"]
        OG["동적 OG / PNG 카드 생성기"]
    end

    subgraph Supabase["Supabase Platform"]
        Auth["Supabase Auth\n(Google / Discord Native + Naver Custom OAuth)"]
        DB["PostgreSQL + RLS\n(마스터 DB / 유저 동기화 DB)"]
        Storage["Storage / Cloudflare R2\n(WebP 캐릭터·아이콘 에셋)"]
    end

    subgraph Auto["자동화 파이프라인 (GitHub Actions / Edge Cron)"]
        Watch["공식 공지·위키 변경 감지기"]
        LLM["AI 구조화 파서\n(JSON Schema + 규칙 검증)"]
        Discord["Discord Webhook 알림\n(1클릭 검수 링크)"]
    end

    UI <--> LS
    UI --> MW --> ISR
    UI --> API
    UI <--> Auth
    ISR --> DB
    API --> DB
    API --> Storage
    API -.->|"저장 시 즉시 갱신"| ISR
    Watch --> LLM --> DB
    LLM --> Discord
    Discord -.->|"관리자 1클릭 승인"| API
```

---

## 2. 핵심 아키텍처 전략

### 2.1 트래픽 & 비용 방어: ISR + On-demand Revalidation
가이드북 요청의 90% 이상은 모든 유저가 동일하게 보는 **마스터 데이터 조회**다.

1. **공개 가이드 페이지**(`/characters`, `/characters/[slug]`, `/parties`, `/cases`, `/cases/[slug]`, `/codes`)는 `fetch`/쿼리에 캐시 태그(`tags: ['characters', 'case:ch1-cinderella-ball']`)를 붙여 **Vercel Edge에 캐싱**한다.
2. **관리자 페이지(`/admin`)에서 저장**하거나 **자동화 파이프라인이 게시를 승인**하는 순간에만 `revalidateTag(...)`를 호출해 해당 페이지 캐시를 1초 만에 최신화한다.
3. **효과**: 오픈 당일 동시접속이 몰려도 DB 읽기 부하가 거의 증가하지 않으며, 페이지 전환 속도가 정적 사이트 수준으로 유지된다.

### 2.2 추리 수첩 & 스토리 분기 비주얼 플로우 + 퍼즐 UX + 스포일러 방어
- **비주얼 노드 & 애니메이션 흐름 디자인 (단순 텍스트 버튼 배제)**:
  - **시각화된 노드 유형**: `장면(둥근 아이콘 카드)` · `선택지 분기(심볼/분기 배지 카드)` · `추리 퍼즐(단서 슬롯이 있는 잠금 노드)` · `엔딩/숨겨진 보상(트로피·열쇠 심볼 노드)`로 유형별 형태와 색감을 명확히 차별화.
  - **흘러가는 경로 애니메이션**: 유저가 선택한 분기 경로는 `React Flow` 커스텀 SVG 엣지(Soft Violet → Indigo 그라데이션 + 흐르는 대시/광원 애니메이션)로 연결해 사건 진행 방향을 직관적으로 시각화. 미탐색 분기는 연한 점선 흐름으로 표시.
  - **단서 퍼즐 결합 인터랙션**: 획득한 단서 칩(퍼즐 조각 형태)을 클릭하거나 추리 노드의 빈 퍼즐 슬롯에 드래그/탭해 끼워 맞추면 잠금 해제 애니메이션과 함께 다음 분기가 열리는 인터랙티브 연출 구현.
  - **반응형 듀얼 뷰**: PC에서는 줌/패닝 가능한 인터랙티브 그래프, 모바일에서는 흐르는 세로 연결선(Flow Line) 기반의 비주얼 카드 타임라인 + 하단 단서 퍼즐 트레이로 자동 전환.
- **자유 사건 수첩 (Freeform Case Notebook)**:
  - 공식 공략이 없는 신규 챕터에서도 동일한 비주얼 노드/퍼즐 캔버스를 이용해 유저가 직접 사건 보드를 생성·편집하고 `user_custom_cases`에 실시간 동기화.
- **ISR 캐싱 + 개인화 스포일러 쉴드 결합**:
  - 공식 사건·분기 마스터 구조는 정적 ISR로 빠르게 서빙하고, 클라이언트에서 유저의 `user_story_node_states` / `user_case_notes`와 결합해 **미도달 노드·정답 추론을 블러/잠금 처리**한다. (DB 부하 없이 완벽한 개인화 스포일러 보호)

### 2.3 이미지 파이프라인 & Egress 최적화
- **업로드 시 최적화**: `/admin` 업로더에서 브라우저 단(`canvas` / `browser-image-compression`)으로 리사이징 + **WebP 변환** 후 업로드.
- **스토리지 추상화**: DB에는 상대 경로 또는 CDN URL을 저장하고, `NEXT_PUBLIC_ASSET_BASE_URL` 환경변수로 추상화해 초기엔 Supabase Storage를 쓰다가 트래픽이 늘면 Egress 무료인 **Cloudflare R2**로 코드 변경 없이 전환 가능하게 설계.

---

## 3. 인증·인가 & 기기 간 동기화 플로우

### 3.1 Cloud SSO 통합 인증 (Google · Discord · Naver) + Admin 이중 인가
- **회원가입 없음 (3종 Cloud SSO 전용)**:
  - **Google / Discord**: Supabase Auth 네이티브 OAuth 프로바이더로 직접 연동.
  - **Naver**: Supabase 기본 내장 프로바이더가 아니므로, Next.js 서버 라우트(`/api/auth/naver` → `/api/auth/naver/callback`)에서 Naver OAuth 2.0 코드 교환 및 프로필 조회 후, 서버 전용 `supabase.auth.admin`으로 `auth.users` 계정을 생성/조회하고 세션을 발급해 **Google·Discord와 동일한 `auth.uid()` 및 RLS 체계로 100% 통합**한다.
- **최초 로그인 트리거**: `auth.users`에 새 유저가 생성되면 PostgreSQL 트리거가 `profiles` 레코드를 `role = 'user'`로 자동 생성.
- **이중 보안 (Defense in Depth)**:
  1. **Next.js Middleware**: `/admin/*` 요청 시 세션 + `profiles.role === 'admin'` 확인 후 미인가 시 즉시 리다이렉트.
  2. **Supabase RLS**: 설령 API를 직접 호출하더라도 DB 정책(`is_admin()`)이 마스터 테이블 쓰기를 원천 차단.

### 3.2 비로그인 → 로그인 병합 & 멀티 기기 충돌 방지

```mermaid
sequenceDiagram
    participant DevA as 기기 A (PC)
    participant LS as localStorage
    participant App as Next.js Client
    participant DB as Supabase DB (RLS)
    participant DevB as 기기 B (모바일)

    DevA->>LS: 비로그인 상태로 숙제·보유 캐릭터 체크
    DevA->>App: Google/Discord/Naver SSO 로그인
    App->>DB: 기존 클라우드 데이터 조회
    alt 클라우드 데이터 없음
        App->>DB: localStorage 데이터 자동 업로드 후 비움
    else 클라우드 데이터 존재
        App->>DevA: 병합 모달 표시 (합치기 / 클라우드 유지 / 현재 기기 덮어쓰기)
        DevA->>DB: 선택 정책에 따라 항목별 Upsert
    end
    DevB->>DB: 모바일에서 숙제 1개 완료 (항목 단위 Upsert)
    DevA->>DB: 탭 포커스 복귀(visibilitychange) 시 최신 변경분 재동기화
```

- **항목 단위 Upsert**: 전체 JSON 덩어리를 덮어쓰지 않고 `(user_id, character_id)`, `(user_id, node_id)`, `(user_id, clue_id)` 또는 `(user_id, checklist_key)` 단위로 Upsert해 기기 간 동시 편집 충돌을 방지한다. (예: PC에서 분기를 선택하고 모바일에서 단서 메모를 적어도 서로 덮어쓰지 않음)
- **낙관적 업데이트 (Optimistic UI)**: 체크박스·분기 선택·재화 수량 변경 시 UI를 즉시 반영하고 백그라운드에서 DB 동기화(메모 입력은 500ms 디바운스 자동 저장, 실패 시 롤백 + 토스트 안내).

---

## 4. 신캐·신규 버전 무관리/저관리 자동화 파이프라인

### 4.1 2단계 자동화 정책 (확정)

| 구분 | 대상 데이터 | 자동화 수준 | 동작 방식 |
| :--- | :--- | :--- | :--- |
| **트랙 A (무인)** | 예약 공개(`publish_at`), 만료 쿠폰/배너 종료, 공식 확정 리딤코드 | **100% 무인 자동** | 크론이 매 10~30분마다 상태 전환 + `revalidateTag` 자동 호출 |
| **트랙 B (확정)** | 신규 캐릭터, 동기 카드, 육성 재화, 패치 밸런스 변경, 추천 파티, **신규 스토리 사건·분기 초안** | **AI 자동 적재 + Discord 1클릭 승인** | 변경 감지 → LLM 구조화 JSON 생성 → 규칙 검증 → `pending_review` 적재 → Discord 알림 → 폰에서 승인 1클릭 |

### 4.2 자동화 파이프라인 상세 단계
1. **감지 (Watcher)**: GitHub Actions Cron (예: 30분~2시간 주기)이 지정된 공식 공지·위키 URL의 본문 해시(`source_hash`)를 비교. 변경이 없으면 즉시 종료(비용 0원).
2. **구조화 (AI Parser)**: 변경 감지 시 본문을 **LLM Structured Output (Strict JSON Schema)**에 전달해 `characters` / `motives` / `redeem_codes` 포맷으로 변환.
3. **무결성 자동 검증 (Zod Validator)**:
   - 필수 필드 누락 여부
   - 캐릭터·동기 카드 **신분(6종) 일치 여부**
   - 파티 **촉매 코스트 합계 ≤ 14** 및 슬롯당 ≤ 3개 여부
4. **적재 & 알림**:
   - 트랙 A(확정 리딤코드 등): DB `upsert` → Next.js `/api/revalidate` 웹훅 호출 → 완료 알림.
   - 트랙 B(신캐/메타 데이터): `status = 'pending_review'`로 적재 + `automation_runs`에 Diff 저장 → **Discord Webhook**으로 관리자에게 요약 및 `/admin/review/[id]` 바로가기 전송.
5. **1클릭 승인**: 관리자가 폰/PC에서 Diff 확인 후 `[승인 & 즉시 공개]` 또는 `[패치 시각 예약 공개]` 클릭.

> [!NOTE]
> 추후 커뮤니티 오픈 JSON 데이터셋(GitHub 저장소)이 활성화되면, 감지기(1단계)를 GitHub Release Webhook으로 교체하고 `external_key` 기준 Upsert를 연결해 **AI 파싱 비용 없이 100% 무인 동기화**로 전환할 수 있습니다.

---

## 5. 권장 프로젝트 디렉토리 구조 (Next.js App Router)

```text
silver-palace-guide/
├── public/
│   ├── manifest.json                 # PWA 매니페스트
│   └── icons/                        # PWA 앱 아이콘 & 기본 에셋
├── supabase/
│   ├── migrations/                   # SQL 마이그레이션 (DDL, 인덱스, RLS, 트리거)
│   └── seed.sql                      # 초기 개발용 샘플 데이터 (신분/속성/용어사전 등)
├── src/
│   ├── app/
│   │   ├── (public)/                 # 유저 가이드북 영역 (반응형 네비게이션)
│   │   │   ├── page.tsx              # 홈 대시보드 (리딤코드 · 픽업 · 숙제 요약)
│   │   │   ├── characters/           # 캐릭터 도감 & [slug] 상세
│   │   │   ├── motives/              # 동기 카드(무기) 도감
│   │   │   ├── parties/              # 고점/대체 파티 & 촉매 14코스트 빌더
│   │   │   ├── cases/                # 추리 수첩: 공식 사건([slug]) & 자유 사건 수첩(notebook/)
│   │   │   ├── calculator/           # 육성 재화 & 천장 계산기
│   │   │   ├── guides/               # 보스 기믹 · 부동산/집사 · 장비/계시
│   │   │   ├── my/                   # 내 박스 · 숙제 · 설정(SSO/탈퇴)
│   │   │   └── privacy/              # 개인정보 처리방침 & 면책 조항
│   │   ├── admin/                    # 1인 관리자 전용 CMS (이중 인증 보호)
│   │   │   ├── page.tsx              # 어드민 대시보드 (검수 대기 · 오류 제보)
│   │   │   ├── characters/           # 캐릭터/무기/재화 CRUD
│   │   │   ├── parties/              # 파티 & 촉매 14코스트 검증 에디터
│   │   │   ├── cases/                # 사건·단서·스토리 분기 트리 에디터
│   │   │   ├── review/               # 자동 수집 검수 큐 (1클릭 승인)
│   │   │   └── import-export/        # JSON 일괄 임포트/백업
│   │   └── api/
│   │       ├── auth/
│   │       │   ├── callback/         # Google/Discord SSO 콜백
│   │       │   └── naver/            # Naver Custom OAuth 시작 & 콜백 (Supabase 세션 통합)
│   │       ├── revalidate/           # 캐시 무효화 웹훅 (Secret 검증)
│   │       ├── og/                   # 동적 OG / 파티 카드 이미지 생성
│   │       └── automation/           # 크론/웹훅 수신 엔드포인트
│   ├── components/
│   │   ├── ui/                       # shadcn/ui 기반 디자인 시스템 (Violet & Indigo)
│   │   ├── character/                # 필터, 상세 탭, 돌파표, 시너지 타임라인
│   │   ├── catalyst/                 # 14코스트 시뮬레이터 인터랙티브 컴포넌트
│   │   ├── caseboard/                # 비주얼 분기 플로우(Animated Edge), 단서 퍼즐 슬롯, 자유 수첩 에디터, 스포일러 쉴드
│   │   └── sync/                     # 로그인 병합 모달 & 동기화 상태 인디케이터
│   ├── lib/
│   │   ├── supabase/                 # client.ts / server.ts / middleware.ts
│   │   ├── validators/               # Zod 스키마 (신분 매칭, 촉매 ≤ 14 검증 등)
│   │   ├── sync/                     # localStorage ↔ Cloud 병합 엔진
│   │   └── automation/               # 해시 비교, LLM Structured Parser, Discord 알림
│   └── types/                        # Supabase 자동 생성 DB 타입 + 도메인 타입
└── .github/
    └── workflows/
        └── sync-game-data.yml        # 정기 변경 감지 & 예약 공개 크론 워크플로우
```

---

## 6. 운영 체크리스트 (배포 전 필수 확인)

- [ ] Supabase 프로젝트 생성 및 `supabase/migrations` 적용
- [ ] Google Cloud Console / Discord Developer Portal / **Naver Developers**에 OAuth 앱 등록 (Redirect URI & 개인정보 처리방침 URL 연결)
- [ ] 본인 관리자 계정에 `profiles.role = 'admin'` 부여 및 일반 계정 차단 테스트
- [ ] 환경변수 설정: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `NAVER_CLIENT_ID`, `NAVER_CLIENT_SECRET`, `REVALIDATE_SECRET`, `DISCORD_WEBHOOK_URL`
- [ ] Vercel 프로덕션 도메인 연결 및 PWA 설치·오프라인 캐시 검증
