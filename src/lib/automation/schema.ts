import type { MasterTable } from "@/lib/validators/backup"

/**
 * LLM 추출 스키마. DB UUID를 LLM이 알 수 없으므로 파티·사건은 slug/key 참조 형태로 받고
 * resolve.ts에서 DB 형식으로 변환한다. Gemini `responseSchema`(OpenAPI 부분집합)로 변환해 사용한다.
 */
type FieldType = "STRING" | "INTEGER" | "NUMBER" | "BOOLEAN"
export type Spec =
  | { t: FieldType; enum?: readonly string[]; desc?: string }
  | { t: "ARRAY"; of: Spec; desc?: string }
  | { t: "OBJECT"; props: Record<string, Spec>; required?: readonly string[]; desc?: string }

const s = (desc?: string, en?: readonly string[]): Spec => ({ t: "STRING", desc, ...(en ? { enum: en } : {}) })
const i = (desc?: string): Spec => ({ t: "INTEGER", desc })
const n = (desc?: string): Spec => ({ t: "NUMBER", desc })
const b = (desc?: string): Spec => ({ t: "BOOLEAN", desc })
const a = (of: Spec, desc?: string): Spec => ({ t: "ARRAY", of, desc })
const o = (props: Record<string, Spec>, required: string[] = [], desc?: string): Spec => ({ t: "OBJECT", props, required, desc })

const ELEMENTS = ["fulmen", "ignis", "glacies", "gravitas", "radiatio", "alba", "ferrugo"] as const
const ROLES = ["dps", "suppressor", "support", "healer"] as const
const IDENTITIES = ["hero", "guardian", "outlaw", "savior", "victim", "witness"] as const
const SLUG = "영문 소문자·숫자·-·_ 로만 구성된 식별자"

export type TableSpec = { required: string[]; props: Record<string, Spec>; label: string }

export const TABLE_SPECS: Partial<Record<MasterTable, TableSpec>> = {
  characters: {
    label: "캐릭터",
    required: ["slug", "name_ko", "rarity", "element", "role", "identity"],
    props: {
      slug: s(SLUG), name_ko: s(), name_en: s(), aliases: a(s()), rarity: i("4 또는 5"),
      element: s("리액터 속성", ELEMENTS), role: s("전투 역할", ROLES), identity: s("신분(6종 중 하나)", IDENTITIES),
      combat_style: s(), summary: s("한 줄 요약"), pull_priority_tip: s(),
      skills: a(o({ key: s(), name: s(), type: s(), desc: s() }, ["key", "name"])),
      constellations: a(o({ rank: i("1~6"), name: s(), effect: s() }, ["rank", "name"])),
      synergy_guide: o({ quick_swap_tip: s(), reactor_combo: s(), execution_tip: s() }),
    },
  },
  motives: {
    label: "동기 카드",
    required: ["slug", "name_ko", "rarity", "identity"],
    props: {
      slug: s(SLUG), name_ko: s(), name_en: s(), aliases: a(s()), rarity: i("3~5"), identity: s("신분(6종 중 하나)", IDENTITIES),
      is_signature: b(), passive_name: s(), passive_desc: s(), obtain_source: s(),
    },
  },
  materials: {
    label: "육성 재화",
    required: ["slug", "name_ko", "category"],
    props: {
      slug: s(SLUG), name_ko: s(), aliases: a(s()), category: s("분류", ["exp", "ascension", "skill", "boss", "currency", "motive"]),
      rarity: i(), farm_location: s(), stamina_cost: i("1회 활력 소모"), avg_drop_per_run: n("1회 평균 드랍"), open_days: a(i("1(월)~7(일)")),
    },
  },
  equipment_sets: {
    label: "장비 세트",
    required: ["slug", "name_ko", "set_bonus_4pc"],
    props: { slug: s(SLUG), name_ko: s(), set_bonus_2pc: s(), set_bonus_4pc: s(), farm_location: s() },
  },
  epiphanies: {
    label: "계시",
    required: ["slug", "name_ko", "unique_passive"],
    props: { slug: s(SLUG), name_ko: s(), unique_passive: s(), recommended_subs: a(s()), obtain_source: s() },
  },
  catalysts: {
    label: "촉매",
    required: ["slug", "name_ko", "cost", "effect_desc"],
    props: {
      slug: s(SLUG), name_ko: s(), aliases: a(s()), cost: i("1~6"), element: s("속성 특화 시", ELEMENTS),
      synergy_tags: a(s()), effect_desc: s(),
    },
  },
  glossary_terms: {
    label: "용어사전",
    required: ["term_ko", "short_desc"],
    props: { term_ko: s(), term_en: s(), short_desc: s("툴팁용 1~2문장"), detail_desc: s(), category: s() },
  },
  redeem_codes: {
    label: "리딤코드",
    required: ["code", "rewards"],
    props: { code: s("쿠폰 코드 문자열"), rewards: s("보상 요약"), expires_at: s("ISO 8601, 오프셋 포함"), source_url: s() },
  },
  party_presets: {
    label: "파티 프리셋",
    required: ["slug", "title", "tier_type", "members"],
    props: {
      slug: s(SLUG), title: s(), tier_type: s("biS=고점, alternative=대체, budget=가성비", ["biS", "alternative", "budget"]),
      main_element: s("대표 속성", ELEMENTS), tags: a(s()), summary: s(), pros: a(s()), cons: a(s()),
      members: a(o({ slot: i("1~4"), character_slug: s("DB에 있는 캐릭터 slug"), role_label: s(), alt_character_slugs: a(s()), alt_note: s() }, ["slot", "character_slug"])),
      catalyst_slots: a(o({ slot: i("1~4"), catalyst_slugs: a(s("DB에 있는 촉매 slug (슬롯당 최대 3개)")) }, ["slot", "catalyst_slugs"])),
      rotation: a(o({ step: i(), character_slug: s(), action: s(), trigger_note: s(), duration_sec: n() }, ["step", "character_slug", "action"])),
    },
  },
  story_cases: {
    label: "사건",
    required: ["slug", "chapter_code", "title", "nodes"],
    props: {
      slug: s(SLUG), chapter_code: s("예: Main 1-1"), title: s(), case_type: s("분류", ["main", "side", "character", "event"]), summary: s("스포일러 없는 도입 요약"),
      nodes: a(o({
        key: s("사건 내에서 유일한 임시 키"), parent_key: s("부모 노드 key (루트는 생략)"),
        node_type: s("노드 유형", ["scene", "choice", "deduction", "ending"]), title: s(), choice_label: s(),
        required_clue_keys: a(s("필요 단서 key")), outcome_summary: s(), reward_note: s(), is_missable: b(),
      }, ["key", "node_type", "title"])),
      clues: a(o({
        key: s("사건 내에서 유일한 임시 키"), title: s(), clue_type: s("단서 유형", ["evidence", "testimony", "document", "suspect"]),
        description: s(), location_hint: s(),
      }, ["key", "title", "clue_type", "description"])),
    },
  },
}

export const SUPPORTED_TABLES = Object.keys(TABLE_SPECS) as MasterTable[]

function toGemini(spec: Spec): Record<string, unknown> {
  switch (spec.t) {
    case "ARRAY":
      return { type: "ARRAY", items: toGemini(spec.of), ...(spec.desc ? { description: spec.desc } : {}) }
    case "OBJECT": {
      const properties = Object.fromEntries(Object.entries(spec.props).map(([k, v]) => [k, toGemini(v)]))
      return { type: "OBJECT", properties, ...(spec.required?.length ? { required: [...spec.required] } : {}), ...(spec.desc ? { description: spec.desc } : {}) }
    }
    default:
      return { type: spec.t, ...(spec.enum ? { format: "enum", enum: [...spec.enum] } : {}), ...(spec.desc ? { description: spec.desc } : {}) }
  }
}

/** 소스가 허용한 테이블만 담은 Gemini `responseSchema` */
export function buildResponseSchema(tables: readonly MasterTable[]): Record<string, unknown> {
  const properties: Record<string, unknown> = {}
  for (const t of tables) {
    const spec = TABLE_SPECS[t]
    if (!spec) continue
    properties[t] = { type: "ARRAY", description: `${spec.label} 목록 (변경·신규 항목만)`, items: toGemini({ t: "OBJECT", props: spec.props, required: spec.required }) }
  }
  return { type: "OBJECT", properties }
}
