import type { ContentStatus, ReportStatus, StoryCaseType, StoryNodeType, ClueType, PartyTierType } from "@/types/database"

export const CONTENT_STATUSES: { key: ContentStatus; label: string }[] = [
  { key: "draft", label: "임시저장" },
  { key: "pending_review", label: "검수 대기" },
  { key: "published", label: "공개" },
  { key: "archived", label: "보관" },
]

export const REPORT_STATUSES: { key: ReportStatus; label: string }[] = [
  { key: "open", label: "접수" },
  { key: "in_progress", label: "처리 중" },
  { key: "resolved", label: "처리 완료" },
  { key: "dismissed", label: "반려" },
]

export const PARTY_TIERS: { key: PartyTierType; label: string }[] = [
  { key: "biS", label: "고점(BiS)" },
  { key: "alternative", label: "대체" },
  { key: "budget", label: "가성비" },
]

export const STORY_CASE_TYPES: { key: StoryCaseType; label: string }[] = [
  { key: "main", label: "메인" },
  { key: "side", label: "사이드" },
  { key: "character", label: "캐릭터" },
  { key: "event", label: "이벤트" },
]

export const STORY_NODE_TYPES: { key: StoryNodeType; label: string; icon: string; className: string }[] = [
  { key: "scene", label: "장면", icon: "🎬", className: "bg-sky-50 text-sky-700 dark:bg-sky-950 dark:text-sky-300" },
  { key: "choice", label: "선택지 분기", icon: "🔀", className: "bg-violet-50 text-violet-700 dark:bg-violet-950 dark:text-violet-300" },
  { key: "deduction", label: "추리 퍼즐", icon: "🧩", className: "bg-amber-50 text-amber-700 dark:bg-amber-950 dark:text-amber-300" },
  { key: "ending", label: "엔딩", icon: "🏆", className: "bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300" },
]

export const CLUE_TYPES: { key: ClueType; label: string }[] = [
  { key: "evidence", label: "증거" },
  { key: "testimony", label: "증언" },
  { key: "document", label: "문서" },
  { key: "suspect", label: "용의자" },
]

export const MOTIVE_REC_TIERS = [
  { key: "signature", label: "전무(종결)" },
  { key: "best_alt", label: "우수 대체" },
  { key: "budget", label: "가성비" },
] as const

export const MATERIAL_CATEGORY_LABELS = [
  { key: "exp", label: "경험치" },
  { key: "ascension", label: "돌파" },
  { key: "skill", label: "스킬" },
  { key: "boss", label: "보스" },
  { key: "currency", label: "재화" },
  { key: "motive", label: "동기 카드" },
] as const

export const MATERIAL_USAGE_LABELS = [
  { key: "ascension", label: "돌파" },
  { key: "skill_basic", label: "평타" },
  { key: "skill_active", label: "스킬" },
  { key: "skill_ult", label: "궁극기" },
  { key: "skill_passive", label: "패시브" },
] as const

export const BANNER_TYPE_LABELS = [
  { key: "character", label: "캐릭터 픽업" },
  { key: "motive", label: "동기 카드 픽업" },
  { key: "beginner", label: "초심자" },
  { key: "standard", label: "상시" },
] as const

export const WEEKDAYS = [
  { key: 1, label: "월" },
  { key: 2, label: "화" },
  { key: 3, label: "수" },
  { key: 4, label: "목" },
  { key: 5, label: "금" },
  { key: 6, label: "토" },
  { key: 7, label: "일" },
] as const

export const toOptions = <K extends string | number>(list: readonly { key: K; label: string }[]) =>
  list.map((x) => ({ value: String(x.key), label: x.label }))

/** 오류 제보 entity_type → 어드민 편집 경로 */
export function adminPathForEntity(entityType: string, entityId: string | null): string | null {
  if (!entityId) return null
  const base: Record<string, string> = {
    character: "/admin/characters",
    motive: "/admin/motives",
    material: "/admin/materials",
    party: "/admin/parties",
    case: "/admin/cases",
  }
  if (base[entityType]) return `${base[entityType]}/${entityId}`
  if (entityType === "code" || entityType === "banner" || entityType === "glossary") return "/admin/codes"
  if (["equipment_set", "epiphany", "catalyst", "gear"].includes(entityType)) return "/admin/gear"
  return null
}
