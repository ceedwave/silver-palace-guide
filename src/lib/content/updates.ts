/**
 * 편집형 콘텐츠 — 진행 중 이벤트·버전 로드맵·핫픽스·공식 채널 (ADR-005, DB 미사용 정적 모듈).
 * 출처: research/2026-12-16-실버-팰리스-최근-공식-업데이트.md (2026-12-16 기준).
 * 공식 미발표 스펙은 확정 사실처럼 쓰지 않고, 출처 성격은 `source` 배지로 구분한다 (ADR-003).
 */

/** 출처 성격 배지 — 공식 웹 공지 / 인게임 공지(커뮤니티 공유본 링크) / 매체 체험 보도 / 위키·가이드 사이트 정리 */
export type SourceKind = "공식 공지" | "인게임 공지" | "체험 보도" | "커뮤니티 정리"

export type SourceRef = { source: SourceKind; url: string }

const NEWS = "https://silverpalace.elementagames.com/ko-kr/newsDetail?id="
const OFFICIAL_X_EN = "https://x.com/SilverPalace_EN"

/* ────────────────────────── 진행 중 이벤트 · 감사 보상 ────────────────────────── */

export type LiveEvent = SourceRef & {
  id: string
  title: string
  category: "감사 보상" | "이벤트" | "시즌 패스" | "커뮤니티"
  summary: string
  rewards: string[]
  /** ISO 8601 (+09:00) */
  startsAt: string
  /** ISO 8601 (+09:00). null = 종료 시각 미정(다음 버전 점검 전 등) */
  endsAt: string | null
  /** endsAt이 null일 때 표시할 종료 문구 */
  endsLabel?: string
}

export const LIVE_EVENTS: LiveEvent[] = [
  {
    id: "thanks-mail-1215",
    title: "감사 보상 우편 지급",
    category: "감사 보상",
    summary: "이용자 의견·피드백에 대한 보답으로 우편 지급 (해외 가이드는 Welcome Gift로 분류).",
    rewards: ["판별 탄환 ×20", "추리 탄환 ×10"],
    startsAt: "2026-12-15T10:00:00+09:00",
    endsAt: null,
    endsLabel: "다음 버전 업데이트 점검 전까지",
    source: "공식 공지",
    url: `${NEWS}318`,
  },
  {
    id: "starlight-gleaning",
    title: "「별을 줍는 밤」",
    category: "이벤트",
    summary: "10회 소진형 뽑기 이벤트 — 총 10개 보물(이스터에그), 첫 회 무료.",
    rewards: ["말 「밤의 질주」", "외형 「마법의 하룻밤」", "탄환 20발 등"],
    startsAt: "2026-12-14T12:00:00+09:00",
    endsAt: "2027-01-25T06:59:59+09:00",
    source: "공식 공지",
    url: `${NEWS}306`,
  },
  {
    id: "truthfinders-warrant",
    title: "시즌 패스 「탐정의 지령」",
    category: "시즌 패스",
    summary: "1.0 시즌 패스 (Truthfinder's Warrant). 「개막 특선」 기간 한정 패키지와 함께 공지.",
    rewards: [],
    startsAt: "2026-12-14T12:00:00+09:00",
    endsAt: "2027-02-17T03:59:59+09:00",
    source: "공식 공지",
    url: `${NEWS}282`,
  },
  {
    id: "silvernia-in-focus",
    title: "「Silvernia in Focus」 스크린샷 콘테스트",
    category: "커뮤니티",
    summary: "인게임 스크린샷 콘테스트. 세부 응모 규칙은 공식 SNS·커뮤니티 공지를 확인하세요.",
    rewards: [],
    startsAt: "2026-12-15T00:00:00+09:00",
    endsAt: "2026-12-21T23:59:59+09:00",
    source: "커뮤니티 정리",
    url: "https://www.silverpalacemeta.com/",
  },
]

/* ────────────────────────── 1.0 ~ 1.1 버전 로드맵 ────────────────────────── */

export type RoadmapBanner = { name: string; bannerTitle: string; note: string }

export type RoadmapPhase = SourceRef & {
  id: string
  version: string
  /** 표시용 기간 문구 (서버 시간·지역별 상이) */
  periodLabel: string
  startsAt: string
  endsAt: string | null
  banners: RoadmapBanner[]
  highlights: string[]
  /** 공식 미발표 등 주의 문구 (ADR-003) */
  caution?: string
}

export const VERSION_ROADMAP: RoadmapPhase[] = [
  {
    id: "v1-0-first-half",
    version: "1.0 전반부",
    periodLabel: "2026.12.14 ~ 2027.01.04 11:59:59",
    startsAt: "2026-12-14T12:00:00+09:00",
    endsAt: "2027-01-04T11:59:59+09:00",
    banners: [{ name: "신데렐라", bannerTitle: "개미의 복수", note: "한정 5성 · 연소 · 아웃로" }],
    highlights: [
      "메인 스토리 「Burned to Cinders」(잿더미 신데렐라)",
      "기이 사건 추론 「되살아난 시체의 수수께끼」 — 단서판 배치에 따른 3가지 결말",
      "브레인스토밍 Phase 1 개방",
    ],
    source: "공식 공지",
    url: `${NEWS}258`,
  },
  {
    id: "v1-0-second-half",
    version: "1.0 후반부",
    periodLabel: "2027.01.04 ~ 2027.01.25",
    startsAt: "2027-01-04T12:00:00+09:00",
    endsAt: "2027-01-25T00:00:00+09:00",
    banners: [{ name: "붉은 장미", bannerTitle: "The Rose Upon the Rood of Blood", note: "한정 5성 · 연소 · 세이비어" }],
    highlights: ["스토리 「Where Love Withers」 오픈", "브레인스토밍 Phase 2 (1월 11일 개방)"],
    caution: "1.0 종료 시점은 1월 24일 밤 ~ 25일 전환 시점으로 안내되며 지역별로 다를 수 있습니다.",
    source: "공식 공지",
    url: OFFICIAL_X_EN,
  },
  {
    id: "v1-1",
    version: "1.1 버전",
    periodLabel: "2027.01.25 시작 예정",
    startsAt: "2027-01-25T00:00:00+09:00",
    endsAt: null,
    banners: [{ name: "분젠", bannerTitle: "황혼의 샛별", note: "등급·클래스 공식 미발표" }],
    highlights: [
      "「지난날의 소망과 첫눈」(Of Bygone Dreams and First Snow)",
      "스토리 「The Séance Mystery」",
      "브레인스토밍 Cognitive Cleansing · Tidal Effect",
    ],
    caution: "분젠은 공식 채널 기준 이름·배너 초상화·출시일만 공개되었습니다. 비공식 DB의 등급·속성·클래스 수치는 확정 정보가 아닙니다.",
    source: "공식 공지",
    url: OFFICIAL_X_EN,
  },
]

/* ────────────────────────── 상설 모드 「브레인스토밍」 단계별 개방 ────────────────────────── */

export type BrainstormPhase = SourceRef & {
  id: string
  name: string
  /** 개방일 (YYYY-MM-DD, KST) */
  opensOn: string
  version: string
}

export const BRAINSTORM_PHASES: BrainstormPhase[] = [
  { id: "brainstorm-phase-1", name: "Phase 1", opensOn: "2026-12-14", version: "1.0 전반부", source: "공식 공지", url: OFFICIAL_X_EN },
  { id: "brainstorm-phase-2", name: "Phase 2", opensOn: "2027-01-11", version: "1.0 후반부", source: "공식 공지", url: OFFICIAL_X_EN },
  { id: "brainstorm-cognitive-cleansing", name: "Cognitive Cleansing", opensOn: "2027-01-25", version: "1.1 버전", source: "공식 공지", url: OFFICIAL_X_EN },
  { id: "brainstorm-tidal-effect", name: "Tidal Effect", opensOn: "2027-02-08", version: "1.1 버전", source: "공식 공지", url: OFFICIAL_X_EN },
]

/* ────────────────────────── 출시 직후 핫픽스 ────────────────────────── */

export type HotfixNote = SourceRef & {
  id: string
  /** 적용일 (YYYY-MM-DD, KST) */
  date: string
  title: string
  items: string[]
}

/** 공식 웹 뉴스란에는 별도 게시물이 없고, 인게임 「수정사항 및 최적화 안내」로 배포됨 (링크는 커뮤니티 공유 전문) */
export const HOTFIX_NOTES: HotfixNote[] = [
  {
    id: "hotfix-2026-12-14",
    date: "2026-12-14",
    title: "1차 수정",
    items: [
      "「우편」의 「모두 수령」 기능 오작동 수정",
      "「덜커덩 팀장」·「구시아」 획득 후 「사무소 명함」 초상화가 해제되지 않던 문제 수정",
    ],
    source: "인게임 공지",
    url: "https://arca.live/b/silverpalace/192225608",
  },
  {
    id: "hotfix-2026-12-15",
    date: "2026-12-15",
    title: "2차 수정 (10시경 갱신)",
    items: [
      "월드·메인 메뉴의 가방 및 지도 상호작용 최적화",
      "12개 언어 텍스트 수정 (아이템명·음성/자막 불일치, 특수문자 누락)",
      "스냅드래곤 870/865 탑재 일부 Android 기기의 캐릭터 교체 시 강제 종료 수정",
      "메인 임무 「중대 사건」 제4막 제3절 「작업장」 진행 불가 수정",
      "「미니 퀴즈 - 고장난 전력망 차단」 완료 불가 수정",
    ],
    source: "인게임 공지",
    url: "https://arca.live/b/silverpalace/192325204",
  },
]

export const HOTFIX_KNOWN_ISSUES_NOTE = "일부 미해결 현상은 인게임 공지의 「1.0 버전 알려진 문제 안내」 항목에서 별도로 관리됩니다."

/* ────────────────────────── 공식 채널 ────────────────────────── */

export type OfficialLink = { id: string; label: string; description: string; url: string }

export const OFFICIAL_LINKS: OfficialLink[] = [
  { id: "portal", label: "공식 포털", description: "한국어 공식 웹사이트", url: "https://silverpalace.elementagames.com/ko-kr/" },
  { id: "news", label: "공식 공지", description: "출시·이벤트·확률 공지 게시판", url: "https://silverpalace.elementagames.com/ko-kr/news" },
  { id: "x-kr", label: "공식 X (KR)", description: "한국어 공식 계정", url: "https://x.com/SilverPalace_ko" },
  { id: "naver-lounge", label: "네이버 라운지", description: "국내 공식 소통 채널", url: "https://game.naver.com/lounge/Silver_Palace/home" },
  { id: "discord", label: "공식 Discord", description: "글로벌 공식 커뮤니티", url: "https://discord.gg/silverpalace" },
  { id: "youtube", label: "공식 YouTube", description: "테스트 피드백·트레일러 소식", url: "https://www.youtube.com/post/UgkxRCKNctyHX1JLTPAnl-vhHxKL4-Bgq1MB" },
  { id: "epic", label: "Epic Games Store", description: "PC 스토어 페이지", url: "https://store.epicgames.com/p/silver-palace-9c18fb?lang=ko" },
]

/* ────────────────────────── 순수 헬퍼 ────────────────────────── */

const DAY_MS = 86_400_000

export type EventPhase = "upcoming" | "live" | "ended"

export function eventPhase(e: Pick<LiveEvent, "startsAt" | "endsAt">, now: number): EventPhase {
  if (Date.parse(e.startsAt) > now) return "upcoming"
  if (e.endsAt !== null && Date.parse(e.endsAt) <= now) return "ended"
  return "live"
}

/** 대상 시각까지 남은 일수(올림). 0이면 당일 마감·시작 */
export function daysUntil(iso: string, now: number): number {
  return Math.max(0, Math.ceil((Date.parse(iso) - now) / DAY_MS))
}

/** 현재 진행 중인 로드맵 단계 id (없으면 null) */
export function currentRoadmapPhaseId(now: number): string | null {
  const p = VERSION_ROADMAP.find((r) => Date.parse(r.startsAt) <= now && (r.endsAt === null || Date.parse(r.endsAt) > now))
  return p?.id ?? null
}

const pad = (n: number) => String(n).padStart(2, "0")

/** ISO → `2026.12.14` (KST 고정 — 서버/클라이언트 동일 결과) */
export function formatKstDate(iso: string): string {
  const d = new Date(Date.parse(iso) + 9 * 3_600_000)
  return `${d.getUTCFullYear()}.${pad(d.getUTCMonth() + 1)}.${pad(d.getUTCDate())}`
}

/** ISO → `2027.01.25 06:59` (KST) */
export function formatKstDateTime(iso: string): string {
  const d = new Date(Date.parse(iso) + 9 * 3_600_000)
  return `${formatKstDate(iso)} ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`
}

export function formatEventPeriod(e: Pick<LiveEvent, "startsAt" | "endsAt" | "endsLabel">): string {
  return `${formatKstDateTime(e.startsAt)} ~ ${e.endsAt ? formatKstDateTime(e.endsAt) : (e.endsLabel ?? "종료 미정")}`
}
