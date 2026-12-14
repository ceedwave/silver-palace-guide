import type { CombatRole, IdentityType, ReactorElement } from "@/types/database"

/** 7개 리액터 속성 — 한글 병기 라벨 (label은 어드민 셀렉트/배지 공용, short는 좁은 UI용) */
export const REACTOR_ELEMENTS: { key: ReactorElement; label: string; short: string }[] = [
  { key: "ignis", label: "연소 (Ignis)", short: "연소" },
  { key: "glacies", label: "응결 (Glacies)", short: "응결" },
  { key: "fulmen", label: "전격 (Fulmen)", short: "전격" },
  { key: "gravitas", label: "중력 (Gravitas)", short: "중력" },
  { key: "radiatio", label: "방사 (Radiatio)", short: "방사" },
  { key: "alba", label: "정화 (Alba)", short: "정화" },
  { key: "ferrugo", label: "부식 (Ferrugo)", short: "부식" },
]

export function elementLabel(key: ReactorElement | null | undefined): string {
  return REACTOR_ELEMENTS.find((e) => e.key === key)?.label ?? ""
}

export const COMBAT_ROLES: { key: CombatRole; label: string }[] = [
  { key: "dps", label: "딜러" },
  { key: "suppressor", label: "제압" },
  { key: "support", label: "서포터" },
  { key: "healer", label: "힐러" },
]

export const IDENTITIES: { key: IdentityType; label: string }[] = [
  { key: "hero", label: "영웅" },
  { key: "guardian", label: "수호자" },
  { key: "outlaw", label: "무법자" },
  { key: "savior", label: "구원자" },
  { key: "victim", label: "희생자" },
  { key: "witness", label: "목격자" },
]

/** 파티 전체 촉매 코스트 상한 / 슬롯당 최대 장착 수 (DB 트리거와 동일 규칙) */
export const CATALYST_MAX_TOTAL_COST = 14
export const CATALYST_MAX_PER_SLOT = 3

export function roleLabel(key: CombatRole): string {
  return COMBAT_ROLES.find((r) => r.key === key)?.label ?? key
}

export function identityLabel(key: IdentityType): string {
  return IDENTITIES.find((i) => i.key === key)?.label ?? key
}

export const PARTY_TIERS = [
  { key: "biS", label: "고점" },
  { key: "alternative", label: "대체" },
  { key: "budget", label: "가성비" },
] as const

export const MOTIVE_REC_TIERS = {
  signature: "전용 (전무)",
  best_alt: "우수 대체",
  budget: "가성비",
} as const

/** 일일/주간 숙제 항목 (PRD F10). 리셋 시각은 src/lib/time/reset.ts의 가정을 따른다. */
export const CHECKLIST_ITEMS = {
  daily: [
    { key: "daily:missions", label: "일일 임무" },
    { key: "daily:vitality", label: "활력 소모" },
    { key: "daily:estate", label: "부동산 수금" },
  ],
  weekly: [
    { key: "weekly:boss", label: "주간 보스" },
    { key: "weekly:missions", label: "주간 임무" },
  ],
} as const
