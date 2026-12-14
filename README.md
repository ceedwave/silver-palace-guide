# 실버 팰리스 가이드북

《실버 팰리스》 비공식 가이드북 웹앱 (PWA). 설계 문서는 [PLAN.md](./PLAN.md)와 [docs/](./docs)를 참고하세요.

- **스택**: Next.js 16 (App Router, Cache Components) · TypeScript · Tailwind CSS v4 · shadcn/ui · Supabase · Vercel
- **인증**: Google · Discord (Supabase 네이티브) + Naver (Custom OAuth → Supabase 세션 통합)

## 시작하기

```bash
npm install
cp .env.example .env.local   # 값 채우기
npm run dev                  # http://localhost:3000
```

Supabase 키 없이도 공개 페이지는 열람할 수 있습니다. 이 상태에서 `/admin`은 항상 `/login`으로 리다이렉트됩니다(Fail-Closed).

## 스크립트

| 명령 | 설명 |
| :--- | :--- |
| `npm run dev` | 개발 서버 |
| `npm run typecheck` | 라우트 타입 생성(`next typegen`) + `tsc --noEmit` |
| `npm run lint` | ESLint |
| `npm run build` | 프로덕션 빌드 |
| `npm test` | 순수 로직 단위 테스트 (`node:test`) |

## Supabase 셋업

1. Supabase 프로젝트를 만든 뒤 `supabase/migrations/*.sql`을 파일명 순서대로 적용합니다.
   - CLI: `npx supabase link --project-ref <ref>` → `npx supabase db push`
   - 또는 SQL Editor에서 0001 → 0007 순서로 실행
2. (선택) `supabase/seed.sql`로 용어사전 샘플 투입
3. **Authentication → Providers**에서 Google / Discord 활성화 및 Client ID/Secret 등록
4. **Authentication → URL Configuration**의 Redirect URLs에 `<도메인>/api/auth/callback` 추가
5. Naver Developers에 앱 등록 → Callback URL `<도메인>/api/auth/naver/callback`, `.env.local`에 `NAVER_CLIENT_ID/SECRET` 설정
6. 본인 계정으로 1회 로그인한 뒤 SQL Editor에서 관리자로 지정합니다.
   ```sql
   update public.profiles set role = 'admin' where id = '<내 auth.users id>';
   ```
   `role`은 사용자 JWT로는 변경할 수 없도록 트리거로 잠겨 있습니다.

## 디렉터리

```text
src/
├── proxy.ts                  # (구 middleware) 세션 갱신 + /admin 1차 인가
├── app/
│   ├── (public)/             # 홈 · 캐릭터 · 파티 · 추리수첩 · 내 정보 · 개인정보 처리방침
│   ├── admin/                # 관리자 CMS (서버 재확인 2차 인가)
│   ├── login/                # Google · Discord · Naver 로그인
│   ├── auth/actions.ts       # OAuth 시작 / 로그아웃 Server Actions
│   ├── api/auth/callback     # Google·Discord 코드 교환
│   ├── api/auth/naver        # Naver OAuth 시작 & 콜백
│   ├── api/account/delete    # 회원 탈퇴 (CASCADE)
│   ├── manifest.ts, icons/   # PWA 매니페스트 & 생성형 아이콘
├── components/layout/        # 사이드바 · 하단 5탭 · 상단바 · 푸터
├── lib/supabase/             # client / server / admin / middleware
└── types/database.ts         # DB 타입 (추후 supabase gen types로 교체)
supabase/
├── migrations/               # Enum · 테이블 · 인덱스 · 트리거 · RLS
└── seed.sql
```

## 배포 & 자동화 설정 (Phase 5)

자동화는 GitHub Actions 크론이 `POST /api/automation/run`을 호출하는 구조입니다.

| 트랙 | 모드 | 주기 | 동작 |
| :--- | :--- | :--- | :--- |
| A (무인) | `scheduled` | 매시 정각 | 만료된 리딤코드 `is_active=false` + `codes` 캐시 무효화, 예약 공개(`publish_at`) 도래 항목의 캐시 태그 무효화 |
| B (AI + 1클릭 승인) | `watch` | 6시간마다 | 소스 본문 해시 비교 → 변경 시에만 Gemini로 구조화 추출 → Zod 검증 → `automation_runs(pending_review)` 적재 → Discord 알림 |

1. **Vercel 환경변수**: `SUPABASE_SERVICE_ROLE_KEY`, `NEXT_PUBLIC_SITE_URL`, `REVALIDATE_SECRET`, `AUTOMATION_SECRET`(`openssl rand -hex 32`), 트랙 B용 `GEMINI_API_KEY`(+ 선택 `GEMINI_MODEL`), `DISCORD_WEBHOOK_URL`(선택).
2. **GitHub Secrets**: `SITE_URL`(배포 도메인), `AUTOMATION_SECRET`(Vercel과 동일 값). 워크플로우는 `.github/workflows/sync-game-data.yml`입니다.
3. **감시 소스 설정**: `src/lib/automation/sources.ts`의 배열에 `url`을 채우고 `enabled: true`로 켭니다(기본은 전부 꺼짐). `tables`로 추출 가능한 테이블을 제한합니다.
4. **수동 점검(dry-run)**: Actions → *sync-game-data* → *Run workflow*에서 mode와 dry-run을 선택하거나 직접 호출합니다.
   ```bash
   curl -X POST "$SITE_URL/api/automation/run" \
     -H "Authorization: Bearer $AUTOMATION_SECRET" -H "Content-Type: application/json" \
     -d '{"mode":"all","dryRun":true}'
   ```
   `AUTOMATION_SECRET` 미설정 503 · 불일치 401 · 잘못된 `mode` 400.
5. **검수**: Discord 알림의 링크 또는 `/admin/review`에서 필드별 Diff를 확인한 뒤 `승인 & 즉시 공개` / `예약 공개로 승인` / `반려`를 누릅니다. 승인 전에는 공개 페이지에 반영되지 않습니다.

> 자동 적재 대상은 DB UUID 없이 표현 가능한 항목(캐릭터·동기 카드·재화·장비·계시·촉매·용어·리딤코드)과, slug로 참조하는 파티·신규 사건입니다. 모든 추출은 어드민 폼과 같은 Zod 규칙(신분 6종, 촉매 슬롯당 3개·합계 14코스트, 분기 트리 순환 금지)을 통과해야 합니다.
