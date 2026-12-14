import { z } from "zod"

import { CATALYST_MAX_PER_SLOT } from "@/lib/constants/game"
import {
  clueType,
  combatRole,
  contentStatus,
  identityType,
  isoDateTime,
  jsonObject,
  optionalDateTime,
  optionalInt,
  optionalText,
  partyTierType,
  publishMeta,
  reactorElement,
  reportStatus,
  requiredText,
  slug,
  storyCaseType,
  storyNodeType,
  textArray,
  uuid,
  uuidArray,
} from "@/lib/validators/common"

const id = uuid.optional()

// -------------------------------------------------------------
// 캐릭터 JSON 컬럼 (구조는 느슨하게, 필수 키만 강제)
// -------------------------------------------------------------
export const characterSkillsSchema = z
  .array(
    z.looseObject({
      key: z.string().min(1),
      name: z.string().min(1),
      type: z.string().optional(),
      desc: z.string().optional(),
      priority: z.number().optional(),
    }),
  )
  .max(30)

export const characterConstellationsSchema = z
  .array(
    z.looseObject({
      rank: z.number().int().min(1).max(6),
      name: z.string().min(1),
      effect: z.string().optional(),
      value_rating: z.union([z.string(), z.number()]).optional(),
      comment: z.string().optional(),
    }),
  )
  .max(6)

export const characterSchema = z.object({
  id,
  slug,
  name_ko: requiredText(100),
  name_en: optionalText(100),
  aliases: textArray,
  rarity: z.union([z.literal(4), z.literal(5)]),
  element: reactorElement,
  role: combatRole,
  combat_style: optionalText(50),
  identity: identityType,
  avatar_url: optionalText(500),
  splash_url: optionalText(500),
  summary: optionalText(500),
  base_stats: jsonObject.default({}),
  skills: characterSkillsSchema.default([]),
  synergy_guide: jsonObject.default({}),
  constellations: characterConstellationsSchema.default([]),
  pull_priority_tip: optionalText(300),
  ...publishMeta,
  source_hash: optionalText(200),
})

export const characterMotiveRecSchema = z.object({
  id,
  character_id: uuid,
  motive_id: uuid,
  rec_tier: z.enum(["signature", "best_alt", "budget"]),
  efficiency_pct: z.number().min(0).max(999.9),
  refinement_note: optionalText(200),
  comment: optionalText(500),
  sort_order: z.number().int().min(-32768).max(32767).default(0),
})

export const characterEquipmentRecSchema = z
  .object({
    id,
    character_id: uuid,
    equipment_set_id: uuid.nullish().transform((v) => v ?? null),
    epiphany_id: uuid.nullish().transform((v) => v ?? null),
    priority_stats: textArray,
    comment: optionalText(500),
    sort_order: z.number().int().min(-32768).max(32767).default(0),
  })
  .refine((v) => v.equipment_set_id || v.epiphany_id, { message: "장비 세트 또는 계시 중 하나는 선택해야 합니다." })

export const MATERIAL_USAGE_TYPES = ["ascension", "skill_basic", "skill_active", "skill_ult", "skill_passive"] as const

export const characterMaterialSchema = z.object({
  id,
  character_id: uuid,
  material_id: uuid,
  usage_type: z.enum(MATERIAL_USAGE_TYPES),
  stage_level: z.number().int().min(1).max(20),
  quantity: z.number().int().min(1).max(10_000_000),
})

// -------------------------------------------------------------
// 동기 카드 / 재화 / 장비 · 계시 · 촉매
// -------------------------------------------------------------
export const motiveSchema = z.object({
  id,
  slug,
  name_ko: requiredText(100),
  name_en: optionalText(100),
  aliases: textArray,
  rarity: z.union([z.literal(3), z.literal(4), z.literal(5)]),
  identity: identityType,
  is_signature: z.boolean().default(false),
  icon_url: optionalText(500),
  base_stats: jsonObject.default({}),
  passive_name: optionalText(100),
  passive_desc: optionalText(2000),
  obtain_source: optionalText(100),
  ...publishMeta,
  source_hash: optionalText(200),
})

export const MATERIAL_CATEGORIES = ["exp", "ascension", "skill", "boss", "currency", "motive"] as const

export const materialSchema = z.object({
  id,
  slug,
  name_ko: requiredText(100),
  aliases: textArray,
  category: z.enum(MATERIAL_CATEGORIES),
  rarity: z.number().int().min(1).max(5).default(3),
  icon_url: optionalText(500),
  farm_location: optionalText(200),
  stamina_cost: optionalInt(0, 1000),
  avg_drop_per_run: z.number().min(0).max(9999.99).nullish().transform((v) => v ?? null),
  open_days: z
    .array(z.number().int().min(1).max(7))
    .max(7)
    .nullish()
    .transform((v) => (v && v.length ? [...new Set(v)].sort() : null)),
  external_key: optionalText(200),
})

export const equipmentSetSchema = z.object({
  id,
  slug,
  name_ko: requiredText(100),
  icon_url: optionalText(500),
  set_bonus_2pc: optionalText(1000),
  set_bonus_4pc: requiredText(1000),
  fixed_stats_info: jsonObject.default({}),
  farm_location: optionalText(200),
  status: contentStatus.default("published"),
  external_key: optionalText(200),
})

export const epiphanySchema = z.object({
  id,
  slug,
  name_ko: requiredText(100),
  icon_url: optionalText(500),
  unique_passive: requiredText(2000),
  recommended_subs: textArray,
  obtain_source: optionalText(200),
  status: contentStatus.default("published"),
  external_key: optionalText(200),
})

export const catalystSchema = z.object({
  id,
  slug,
  name_ko: requiredText(100),
  aliases: textArray,
  icon_url: optionalText(500),
  cost: z.number().int().min(1).max(6),
  element: reactorElement.nullish().transform((v) => v ?? null),
  synergy_tags: textArray,
  effect_desc: requiredText(2000),
  status: contentStatus.default("published"),
  external_key: optionalText(200),
})

// -------------------------------------------------------------
// 파티 프리셋
// -------------------------------------------------------------
const slotNo = z.number().int().min(1).max(4)

export const partyMemberSchema = z.object({
  slot: slotNo,
  character_id: uuid,
  role_label: optionalText(50),
  alt_character_ids: uuidArray,
  alt_note: optionalText(300),
})

export const catalystPlanSchema = z.object({
  total_cost: z.number().int().optional(),
  slots: z
    .array(
      z.object({
        slot: slotNo,
        catalyst_ids: z.array(uuid).max(CATALYST_MAX_PER_SLOT, `슬롯당 촉매는 최대 ${CATALYST_MAX_PER_SLOT}개입니다.`),
      }),
    )
    .max(4)
    .default([]),
})

export const rotationStepSchema = z.object({
  step: z.number().int().min(1).max(100),
  character_id: uuid,
  action: requiredText(200),
  trigger_note: optionalText(300),
  duration_sec: z.number().min(0).max(600).nullish().transform((v) => v ?? null),
})

export const partyPresetSchema = z
  .object({
    id,
    slug,
    title: requiredText(120),
    tier_type: partyTierType,
    main_element: reactorElement.nullish().transform((v) => v ?? null),
    tags: textArray,
    members: z.array(partyMemberSchema).min(1, "멤버를 1명 이상 지정해 주세요.").max(4),
    catalyst_plan: catalystPlanSchema,
    rotation_timeline: z.array(rotationStepSchema).max(60).default([]),
    pros: textArray,
    cons: textArray,
    summary: optionalText(1000),
    ...publishMeta,
    source_hash: optionalText(200),
  })
  .superRefine((v, ctx) => {
    const slots = v.members.map((m) => m.slot)
    if (new Set(slots).size !== slots.length) {
      ctx.addIssue({ code: "custom", path: ["members"], message: "슬롯 번호가 중복되었습니다." })
    }
    const chars = v.members.map((m) => m.character_id)
    if (new Set(chars).size !== chars.length) {
      ctx.addIssue({ code: "custom", path: ["members"], message: "같은 캐릭터를 두 슬롯에 배치할 수 없습니다." })
    }
    const planSlots = v.catalyst_plan.slots.map((s) => s.slot)
    if (new Set(planSlots).size !== planSlots.length) {
      ctx.addIssue({ code: "custom", path: ["catalyst_plan"], message: "촉매 슬롯 번호가 중복되었습니다." })
    }
    const memberSet = new Set(chars)
    v.rotation_timeline.forEach((step, i) => {
      if (!memberSet.has(step.character_id)) {
        ctx.addIssue({
          code: "custom",
          path: ["rotation_timeline", i, "character_id"],
          message: "로테이션에는 파티 멤버만 지정할 수 있습니다.",
        })
      }
    })
  })

// -------------------------------------------------------------
// 사건 · 단서 · 분기 노드
// -------------------------------------------------------------
export const storyCaseSchema = z.object({
  id,
  slug,
  chapter_code: requiredText(50),
  title: requiredText(200),
  case_type: storyCaseType.default("main"),
  summary: optionalText(2000),
  cover_image_url: optionalText(500),
  default_spoiler: z.boolean().default(true),
  sort_order: z.number().int().default(0),
  ...publishMeta,
  source_hash: optionalText(200),
})

export const storyNodeSchema = z.object({
  id,
  case_id: uuid,
  parent_node_id: uuid.nullish().transform((v) => v ?? null),
  node_type: storyNodeType,
  title: requiredText(200),
  choice_label: optionalText(300),
  required_clue_ids: uuidArray,
  outcome_summary: optionalText(4000),
  reward_note: optionalText(1000),
  is_missable: z.boolean().default(false),
  is_spoiler: z.boolean().default(true),
  layout_meta: jsonObject.default({}),
  sort_order: z.number().int().default(0),
})

export const storyClueSchema = z.object({
  id,
  case_id: uuid,
  title: requiredText(200),
  clue_type: clueType,
  location_hint: optionalText(500),
  description: requiredText(4000),
  linked_node_ids: uuidArray,
  icon_url: optionalText(500),
  is_spoiler: z.boolean().default(false),
  sort_order: z.number().int().default(0),
})

// -------------------------------------------------------------
// 리딤코드 · 배너 · 용어사전 · 제보
// -------------------------------------------------------------
export const redeemCodeSchema = z.object({
  id,
  code: z
    .string()
    .trim()
    .min(1, "코드를 입력해 주세요.")
    .max(64)
    .transform((v) => v.toUpperCase())
    .pipe(z.string().regex(/^[A-Z0-9_-]+$/, "코드는 영문·숫자·-·_만 사용할 수 있습니다.")),
  rewards: requiredText(500),
  expires_at: optionalDateTime,
  is_active: z.boolean().default(true),
  source_url: z.url().nullish().or(z.literal("")).transform((v) => v || null),
})

export const BANNER_TYPES = ["character", "motive", "beginner", "standard"] as const

export const bannerSchema = z
  .object({
    id,
    title: requiredText(120),
    banner_type: z.enum(BANNER_TYPES),
    featured_ids: uuidArray,
    banner_image_url: optionalText(500),
    starts_at: isoDateTime,
    ends_at: isoDateTime,
    patch_version: z.string().trim().min(1).max(20).default("1.0"),
  })
  .refine((v) => new Date(v.ends_at) > new Date(v.starts_at), {
    path: ["ends_at"],
    message: "종료 시각은 시작 시각 이후여야 합니다.",
  })

export const glossaryTermSchema = z.object({
  id,
  term_ko: requiredText(100),
  term_en: optionalText(100),
  short_desc: requiredText(300),
  detail_desc: optionalText(4000),
  category: z.string().trim().min(1).max(50).default("combat"),
})

export const reportUpdateSchema = z.object({
  id: uuid,
  status: reportStatus,
  admin_note: optionalText(2000),
})

export type CharacterInput = z.input<typeof characterSchema>
export type PartyPresetInput = z.input<typeof partyPresetSchema>
