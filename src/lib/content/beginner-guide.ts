/**
 * 편집형 콘텐츠 — 입문 가이드: 전투 핵심·가챠 규칙·플랫폼/최적화 FAQ (ADR-005).
 * 출처: research/2026-12-16-실버-팰리스-최근-공식-업데이트.md (2026-12-16 기준).
 * 출처 성격이 다른 항목은 `source` 배지로 구분하고, 미확인 수치는 싣지 않는다 (ADR-003).
 */
import type { SourceRef } from "./updates"

const NEWS = "https://silverpalace.elementagames.com/ko-kr/newsDetail?id="
/** 공식 「탐정 실전 매뉴얼 1」 — 전투 시스템(그로기·공명) 안내 */
const COMBAT_MANUAL = `${NEWS}222`
/** 정식판 전투·편의성 변경점 정리 (가이드 사이트) */
const PATCH_SUMMARY = "https://www.silverpalacebuild.com/patch-notes"

export type CombatGuide = SourceRef & {
  id: string
  title: string
  termEn?: string
  summary: string
  tips?: string[]
}

export const COMBAT_GUIDES: CombatGuide[] = [
  {
    id: "parry-combo",
    title: "패링 · 연속 콤보",
    termEn: "Parry",
    summary: "적의 특정 공격 직전에 노란색 원이 표시되면 패리를 발동할 수 있고, 성공 시 연속 콤보로 이어집니다.",
    source: "커뮤니티 정리",
    url: PATCH_SUMMARY,
  },
  {
    id: "groggy-execution",
    title: "그로기 · 처형 · 취약",
    termEn: "Execution / Weakened",
    summary: "피해를 쌓아 적의 그로기 게이지를 소진시키면 처형을 발동해 짧은 시간 동안 취약 상태로 만들 수 있습니다.",
    source: "공식 공지",
    url: COMBAT_MANUAL,
  },
  {
    id: "synchronised-combat",
    title: "동기화 전투",
    termEn: "Synchronised Combat",
    summary: "차지 공격·차지 스킬 사용 중 캐릭터를 교체해도 이전 캐릭터가 필드에 남아 해당 동작을 끝까지 수행합니다.",
    source: "커뮤니티 정리",
    url: PATCH_SUMMARY,
  },
  {
    id: "reactor-resonance",
    title: "리액터 공명",
    termEn: "Resonance",
    summary: "공격할 때마다 게이지가 누적되고, 가득 차면 리액터 속성 효과를 발동합니다.",
    source: "공식 공지",
    url: COMBAT_MANUAL,
  },
  {
    id: "casual-mode",
    title: "캐주얼 모드",
    summary: "좌클릭 연타 콤보, 피격 경고, 시간 지연을 제공해 액션 조작 부담을 줄여 주는 모드입니다.",
    source: "커뮤니티 정리",
    url: PATCH_SUMMARY,
  },
  {
    id: "restart-deduction",
    title: "추론 되감기",
    termEn: "Restart Deduction",
    summary: "기이 사건 추론의 단서판 좌측 하단에서 추론을 재시작하면, 임무 전체를 반복하지 않고 증거판만 초기화해 다른 결말·수집품·업적을 회수할 수 있습니다.",
    tips: ["「되살아난 시체의 수수께끼」는 단서판 배치에 따라 진엔딩 포함 3가지 결말이 있습니다."],
    source: "커뮤니티 정리",
    url: PATCH_SUMMARY,
  },
]

/** 1.0 파티 로테이션·촉매 공통 규칙 — 출처: research/2026-12-16-Research-Report.md (해외 가이드 정리) */
export type RotationRule = SourceRef & {
  id: string
  title: string
  summary: string
}

const META_GUIDES = "https://www.silverpalacemeta.com/guides/"

export const ROTATION_RULES: RotationRule[] = [
  {
    id: "buff-cycle",
    title: "40~50초 버프·디버프 사이클",
    summary: "대부분의 팀 버프와 실드는 50초, 신시아 2세의 Sweetness Overload(적 받는 피해 +15%)는 40초 지속됩니다. 그래서 40~50초 단위로 한 사이클을 돌리고, 디버프가 만료되면 선발 서포터로 복귀해 다음 사이클을 시작합니다.",
    source: "커뮤니티 정리",
    url: `${META_GUIDES}team-building`,
  },
  {
    id: "tactical-assault",
    title: "전술 습격 교체와 촉매 발동",
    summary: "모든 촉매는 전술 습격(Tactical Assault)을 사용할 때 발동합니다. 서포터 상당수는 전술 습격으로 진입하면 고유 게이지를 즉시 채웁니다(예: 신시아 2세 Fluffiness, 페시 Languor).",
    source: "커뮤니티 정리",
    url: `${META_GUIDES}team-rotation`,
  },
  {
    id: "catalyst-budget",
    title: "촉매 14코스트 7-3-3-1 배분",
    summary: "캐릭터마다 촉매를 최대 3개 장착하고, 파티 전체가 위기 레벨에 따라 최대 14코스트를 공유합니다. 기본 배분은 딜러 7 · 격파 3 · 서포터 3 · 힐러 1입니다. 알바·빙결·방사·부식처럼 전용 14코스트 세팅이 없는 속성은 12코스트 세팅이 권장됩니다.",
    source: "커뮤니티 정리",
    url: "https://www.silverpalacemeta.com/catalysts",
  },
  {
    id: "stun-energy",
    title: "스턴으로 리액터 에너지 회수",
    summary: "스턴 직전에 브레이커의 전술 습격으로 격파하면 스턴 시 24초마다 리액터 에너지 +20을 회수합니다. 처형 후 취약 상태(받는 피해 +20%)에 딜러의 폭딜을 몰아넣습니다.",
    source: "커뮤니티 정리",
    url: `${META_GUIDES}team-rotation`,
  },
  {
    id: "sync-charge-swap",
    title: "동기화 전투 차지 캔슬 교체",
    summary: "차지 동작 중 교체해도 이전 캐릭터가 필드에 남아 동작을 끝까지 수행합니다. 예를 들어 신데렐라는 Re-Smelt(20발 사격)를 발동한 직후 서포터로 교체해도 사격을 마치므로, 그동안 서포터 버프를 깔 수 있습니다.",
    source: "커뮤니티 정리",
    url: "https://www.silverpalacebuild.com/characters/cinderella/build",
  },
]

/** 사이트 촉매 빌더는 촉매별 코스트 합산(≤ 14)으로 검증하므로 인게임 장착 비용(1·2·4) 표기와 다를 수 있음 */
export const ROTATION_COST_NOTE =
  "이 사이트의 촉매 빌더·추천 파티는 촉매별 코스트 합산으로 14코스트 상한을 검사하므로, 인게임 슬롯별 장착 비용 표기와 숫자가 다를 수 있습니다."

export type GachaRule = SourceRef & {
  id: string
  title: string
  detail: string
}

export const GACHA_RULES: GachaRule[] = [
  {
    id: "limited-5star-rate",
    title: "한정 5성 기본 획득 확률",
    detail: "기간 한정 공연의 5성 한정 캐릭터 기본 획득 확률은 0.4%입니다.",
    source: "공식 공지",
    url: `${NEWS}258`,
  },
  {
    id: "standard-pity",
    title: "상설 공연 「막이 내린 뒤」 보장 규칙",
    detail: "10회 내 4성 이상 확정, 80회 내 5성 확정, 누적 200회 시 5성 선택 수령.",
    source: "체험 보도",
    url: "https://www.gamey.kr/news/articleView.html?idxno=3020407",
  },
]

/** 한정 픽업 천장 세부 구조는 공식 웹 공지 전문에서 확인되지 않음 — 수치 없이 주의 문구만 노출 */
export const GACHA_CAUTION =
  "기간 한정 픽업의 천장과 픽업 실패 시 보장 구조는 공식 웹 공지 전문에서 아직 확인되지 않았습니다. 커뮤니티에서 도는 수치는 확정 정보가 아니므로, 뽑기 전 인게임 「개막 규칙」을 직접 확인하세요."

export type PlatformFaq = SourceRef & {
  id: string
  question: string
  answer: string
}

export const PLATFORM_FAQ: PlatformFaq[] = [
  {
    id: "cross-save",
    question: "플랫폼 간 데이터가 연동되나요?",
    answer: "PC(공식 런처·에픽게임즈 스토어), PS5, iOS, Android가 같은 서버에서 크로스 세이브를 지원합니다. 크로스 플레이 매칭 범위는 보도마다 엇갈리므로 인게임 안내를 확인하세요.",
    source: "커뮤니티 정리",
    url: "https://www.silverpalacemeta.com/",
  },
  {
    id: "unannounced-platforms",
    question: "Steam·Xbox·Nintendo Switch 버전이 있나요?",
    answer: "2026년 12월 16일 기준 Steam·Xbox·Nintendo Switch 버전은 공식 발표가 없습니다.",
    source: "커뮤니티 정리",
    url: "https://www.silverpalacemeta.com/",
  },
  {
    id: "pc-upscaling",
    question: "PC에서 지원하는 업스케일링 옵션은?",
    answer: "DLSS 4(프레임 보간 포함), FSR 4.1.1.0, XeSS 2.0.2.68, TSR을 지원하는 것으로 정리되어 있습니다.",
    source: "커뮤니티 정리",
    url: "https://namu.wiki/w/%EC%8B%A4%EB%B2%84%20%ED%8C%B0%EB%A6%AC%EC%8A%A4",
  },
  {
    id: "intel-bios",
    question: "인텔 13·14세대 CPU에서 크래시가 나요.",
    answer: "알려진 CPU 결함으로 인한 크래시·다운을 막기 위해 메인보드 BIOS를 최신으로 업데이트하고, 필요하면 Intel XTU로 퍼포먼스 코어 비율을 낮추도록 공식 권고하고 있습니다.",
    source: "공식 공지",
    url: `${NEWS}56`,
  },
  {
    id: "android-play-store",
    question: "Android에서 다운로드 오류가 나요.",
    answer: "Google Play 스토어를 50.x 버전 이상으로 업데이트한 뒤 다시 시도하도록 공식 출시 FAQ에서 권장합니다.",
    source: "공식 공지",
    url: `${NEWS}246`,
  },
]
