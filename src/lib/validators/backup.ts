import { z } from "zod"

import {
  bannerSchema,
  catalystSchema,
  characterEquipmentRecSchema,
  characterMaterialSchema,
  characterMotiveRecSchema,
  characterSchema,
  epiphanySchema,
  equipmentSetSchema,
  glossaryTermSchema,
  materialSchema,
  motiveSchema,
  partyPresetSchema,
  redeemCodeSchema,
  storyCaseSchema,
  storyClueSchema,
  storyNodeSchema,
} from "@/lib/validators/master"

export const BACKUP_FORMAT = "silver-palace-backup"
export const BACKUP_VERSION = 1

/** FK 의존 순서 (임포트는 이 순서대로 Upsert, 삭제 역순) */
export const MASTER_TABLES = [
  "materials",
  "motives",
  "equipment_sets",
  "epiphanies",
  "catalysts",
  "characters",
  "character_motive_recs",
  "character_materials",
  "character_equipment_recs",
  "party_presets",
  "story_cases",
  "story_clues",
  "story_nodes",
  "redeem_codes",
  "banners",
  "glossary_terms",
] as const

export type MasterTable = (typeof MASTER_TABLES)[number]

export const TABLE_LABELS: Record<MasterTable, string> = {
  materials: "육성 재화",
  motives: "동기 카드",
  equipment_sets: "장비 세트",
  epiphanies: "계시",
  catalysts: "촉매",
  characters: "캐릭터",
  character_motive_recs: "캐릭터-동기 카드 추천",
  character_materials: "캐릭터-재화 매핑",
  character_equipment_recs: "캐릭터-장비 추천",
  party_presets: "파티 프리셋",
  story_cases: "사건",
  story_clues: "단서",
  story_nodes: "분기 노드",
  redeem_codes: "리딤코드",
  banners: "배너",
  glossary_terms: "용어사전",
}

/** 행 검증 스키마 — 어드민 폼과 동일 규칙 (created_at/updated_at 등 미지정 키는 제거) */
export const ROW_SCHEMAS: Record<MasterTable, z.ZodType> = {
  materials: materialSchema,
  motives: motiveSchema,
  equipment_sets: equipmentSetSchema,
  epiphanies: epiphanySchema,
  catalysts: catalystSchema,
  characters: characterSchema,
  character_motive_recs: characterMotiveRecSchema,
  character_materials: characterMaterialSchema,
  character_equipment_recs: characterEquipmentRecSchema,
  party_presets: partyPresetSchema,
  story_cases: storyCaseSchema,
  story_clues: storyClueSchema,
  story_nodes: storyNodeSchema,
  redeem_codes: redeemCodeSchema,
  banners: bannerSchema,
  glossary_terms: glossaryTermSchema,
}

/** id 없는 행의 Upsert 충돌 키 (없으면 단순 INSERT) */
export const NATURAL_KEYS: Partial<Record<MasterTable, string>> = {
  materials: "slug",
  motives: "slug",
  equipment_sets: "slug",
  epiphanies: "slug",
  catalysts: "slug",
  characters: "slug",
  party_presets: "slug",
  story_cases: "slug",
  character_motive_recs: "character_id,motive_id",
  character_materials: "character_id,material_id,usage_type,stage_level",
  redeem_codes: "code",
  glossary_terms: "term_ko",
}

export const MAX_ROWS_PER_TABLE = 20_000

export const backupSchema = z.object({
  format: z.literal(BACKUP_FORMAT, { message: `format은 '${BACKUP_FORMAT}'이어야 합니다.` }),
  version: z.literal(BACKUP_VERSION),
  exported_at: z.string().optional(),
  tables: z
    .object(Object.fromEntries(MASTER_TABLES.map((t) => [t, z.array(z.unknown()).max(MAX_ROWS_PER_TABLE).optional()])) as Record<
      MasterTable,
      z.ZodOptional<z.ZodArray<z.ZodUnknown>>
    >)
    .strict(),
})

export type BackupInput = z.input<typeof backupSchema>
