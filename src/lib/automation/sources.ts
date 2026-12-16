import type { MasterTable } from "@/lib/validators/backup"

/**
 * 트랙 B 감시 대상 소스 설정.
 * 새 소스는 배열에 한 항목만 추가하면 되고, `enabled`로 개별 토글한다.
 * 기본값은 전부 비활성(안전한 dry-run 상태)이라 URL을 채우고 켜기 전에는 어떤 외부 호출도 일어나지 않는다.
 *
 * - tables: 이 소스에서 LLM이 추출할 수 있는 마스터 테이블 (스키마·프롬프트 범위를 좁혀 환각과 비용을 줄임)
 * - kind: 프롬프트 힌트
 */
export type AutomationSource = {
  id: string
  name: string
  url: string
  enabled: boolean
  kind: "notice" | "codes" | "wiki"
  tables: MasterTable[]
  /** 추가 지시 (선택) */
  hint?: string
}

export const AUTOMATION_SOURCES: AutomationSource[] = [
  {
    id: "official-notice",
    name: "공식 공지 (패치 노트)",
    url: "https://silverpalace.elementagames.com/ko-kr/news",
    enabled: false,
    kind: "notice",
    tables: ["characters", "motives", "materials", "catalysts", "equipment_sets", "epiphanies", "glossary_terms"],
    hint: "신규 캐릭터/동기 카드/재화/촉매 및 수치 변경만 추출한다. 확인되지 않은 값은 생략한다.",
  },
  {
    id: "official-coupons",
    name: "공식 쿠폰 안내",
    url: "",
    enabled: false,
    kind: "codes",
    tables: ["redeem_codes"],
    hint: "리딤코드 문자열, 보상, 만료 시각(ISO 8601, KST는 +09:00)만 추출한다.",
  },
  {
    id: "community-wiki-parties",
    name: "커뮤니티 위키 (파티·사건)",
    url: "",
    enabled: false,
    kind: "wiki",
    tables: ["party_presets", "story_cases"],
    hint: "파티는 캐릭터·촉매 slug를 그대로 참조한다. 모르는 slug는 만들지 않는다.",
  },
]

export const MAX_SOURCE_BYTES = 2_000_000
export const MAX_LLM_INPUT_CHARS = 60_000

/** URL이 비어 있거나 http(s)가 아니면 실행 대상에서 제외 */
export function activeSources(sources: readonly AutomationSource[] = AUTOMATION_SOURCES): AutomationSource[] {
  return sources.filter((s) => s.enabled && /^https?:\/\//i.test(s.url))
}
