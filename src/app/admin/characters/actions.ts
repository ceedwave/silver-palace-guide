"use server"

import { z } from "zod"

import type { ActionResult } from "@/lib/admin/action-result"
import { deleteRow, getSlug, saveRow } from "@/lib/admin/crud"
import { invalidateTags, runAdminMutation, unwrap } from "@/lib/admin/mutation"
import { characterTag, entityTags } from "@/lib/cache-tags"
import { idParam, uuid } from "@/lib/validators/common"
import {
  characterEquipmentRecSchema,
  characterMaterialSchema,
  characterMotiveRecSchema,
  characterSchema,
} from "@/lib/validators/master"

export async function saveCharacter(input: unknown): Promise<ActionResult> {
  return runAdminMutation(characterSchema, input, async ({ supabase }, data) => {
    const oldSlug = await getSlug(supabase, "characters", data.id)
    const id = await saveRow(supabase, "characters", data)
    // 캐릭터 이름/아이콘은 파티 페이지에도 표시된다
    invalidateTags([...entityTags("characters", "character", data.slug, oldSlug), "parties", "home"])
    return { ok: true, id }
  })
}

export async function deleteCharacter(id: string): Promise<ActionResult> {
  return runAdminMutation(idParam, { id }, async ({ supabase }, { id }) => {
    const slug = await getSlug(supabase, "characters", id)
    await deleteRow(supabase, "characters", id)
    invalidateTags([...entityTags("characters", "character", slug), "parties", "home"])
    return { ok: true }
  })
}

/** 하위 매핑 변경 시: 캐릭터 상세 태그만 무효화 */
async function invalidateCharacterDetail(
  supabase: Parameters<typeof getSlug>[0],
  characterId: string,
) {
  const slug = await getSlug(supabase, "characters", characterId)
  invalidateTags(slug ? [characterTag(slug)] : ["characters"])
}

// -------------------------------------------------------------
// 동기 카드 추천 (신분 불일치 경고)
// -------------------------------------------------------------
export async function saveMotiveRec(input: unknown): Promise<ActionResult> {
  return runAdminMutation(characterMotiveRecSchema, input, async ({ supabase }, data) => {
    const [character, motive] = await Promise.all([
      supabase.from("characters").select("identity").eq("id", data.character_id).single().then(unwrap),
      supabase.from("motives").select("identity, name_ko").eq("id", data.motive_id).single().then(unwrap),
    ])
    const id = await saveRow(supabase, "character_motive_recs", data)
    await invalidateCharacterDetail(supabase, data.character_id)
    const warning =
      character.identity !== motive.identity
        ? `신분 불일치: '${motive.name_ko}'는 이 캐릭터에게 고유 패시브가 발동하지 않습니다. (저장은 완료됨)`
        : undefined
    return { ok: true, id, warning }
  })
}

const childDelete = z.object({ id: uuid, character_id: uuid })

export async function deleteMotiveRec(id: string, characterId: string): Promise<ActionResult> {
  return runAdminMutation(childDelete, { id, character_id: characterId }, async ({ supabase }, d) => {
    await deleteRow(supabase, "character_motive_recs", d.id)
    await invalidateCharacterDetail(supabase, d.character_id)
    return { ok: true }
  })
}

// -------------------------------------------------------------
// 장비 · 계시 추천
// -------------------------------------------------------------
export async function saveEquipmentRec(input: unknown): Promise<ActionResult> {
  return runAdminMutation(characterEquipmentRecSchema, input, async ({ supabase }, data) => {
    const id = await saveRow(supabase, "character_equipment_recs", data)
    await invalidateCharacterDetail(supabase, data.character_id)
    return { ok: true, id }
  })
}

export async function deleteEquipmentRec(id: string, characterId: string): Promise<ActionResult> {
  return runAdminMutation(childDelete, { id, character_id: characterId }, async ({ supabase }, d) => {
    await deleteRow(supabase, "character_equipment_recs", d.id)
    await invalidateCharacterDetail(supabase, d.character_id)
    return { ok: true }
  })
}

// -------------------------------------------------------------
// 육성 재화 소모량 매핑 (UNIQUE: character, material, usage_type, stage_level)
// -------------------------------------------------------------
export async function saveCharacterMaterial(input: unknown): Promise<ActionResult> {
  return runAdminMutation(characterMaterialSchema, input, async ({ supabase }, data) => {
    const { id: rowId, ...row } = data
    let id: string
    if (rowId) {
      id = await saveRow(supabase, "character_materials", data)
    } else {
      const created = unwrap(
        await supabase
          .from("character_materials")
          .upsert(row, { onConflict: "character_id,material_id,usage_type,stage_level" })
          .select("id")
          .single(),
      )
      id = created.id
    }
    await invalidateCharacterDetail(supabase, data.character_id)
    return { ok: true, id }
  })
}

export async function deleteCharacterMaterial(id: string, characterId: string): Promise<ActionResult> {
  return runAdminMutation(childDelete, { id, character_id: characterId }, async ({ supabase }, d) => {
    await deleteRow(supabase, "character_materials", d.id)
    await invalidateCharacterDetail(supabase, d.character_id)
    return { ok: true }
  })
}
