"use server"

import type { ActionResult } from "@/lib/admin/action-result"
import { deleteRow, saveRow } from "@/lib/admin/crud"
import { invalidateTags, runAdminMutation } from "@/lib/admin/mutation"
import { idParam } from "@/lib/validators/common"
import { catalystSchema, epiphanySchema, equipmentSetSchema } from "@/lib/validators/master"

// 장비·계시·촉매는 `gear` 컬렉션 태그 하나로 관리 (캐릭터 상세·파티·촉매 빌더가 함께 부착)
export async function saveEquipmentSet(input: unknown): Promise<ActionResult> {
  return runAdminMutation(equipmentSetSchema, input, async ({ supabase }, data) => {
    const id = await saveRow(supabase, "equipment_sets", data)
    invalidateTags(["gear"])
    return { ok: true, id }
  })
}

export async function saveEpiphany(input: unknown): Promise<ActionResult> {
  return runAdminMutation(epiphanySchema, input, async ({ supabase }, data) => {
    const id = await saveRow(supabase, "epiphanies", data)
    invalidateTags(["gear"])
    return { ok: true, id }
  })
}

export async function saveCatalyst(input: unknown): Promise<ActionResult> {
  return runAdminMutation(catalystSchema, input, async ({ supabase }, data) => {
    const id = await saveRow(supabase, "catalysts", data)
    // 코스트 변경은 파티 프리셋 촉매 합계 표시에도 영향
    invalidateTags(["gear", "parties"])
    return { ok: true, id }
  })
}

const GEAR_TABLES = { equipment_sets: "equipment_sets", epiphanies: "epiphanies", catalysts: "catalysts" } as const

export async function deleteGear(table: keyof typeof GEAR_TABLES, id: string): Promise<ActionResult> {
  return runAdminMutation(idParam, { id }, async ({ supabase }, d) => {
    if (!(table in GEAR_TABLES)) return { ok: false, error: "잘못된 대상입니다." }
    await deleteRow(supabase, GEAR_TABLES[table], d.id)
    invalidateTags(table === "catalysts" ? ["gear", "parties"] : ["gear"])
    return { ok: true }
  })
}
