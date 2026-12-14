import type { CombatRole, IdentityType, ReactorElement } from "@/types/database"

/** 7개 리액터 속성 (한글 공식명 확정 시 label 병기) */
export const REACTOR_ELEMENTS: { key: ReactorElement; label: string }[] = [
  { key: "fulmen", label: "Fulmen" },
  { key: "ignis", label: "Ignis" },
  { key: "glacies", label: "Glacies" },
  { key: "gravitas", label: "Gravitas" },
  { key: "radiatio", label: "Radiatio" },
  { key: "alba", label: "Alba" },
  { key: "ferrugo", label: "Ferrugo" },
]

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
