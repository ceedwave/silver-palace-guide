"use server"

import type { ActionResult } from "@/lib/admin/action-result"
import { deleteRow, saveRow } from "@/lib/admin/crud"
import { invalidateTags, runAdminMutation } from "@/lib/admin/mutation"
import { idParam } from "@/lib/validators/common"
import { motiveSchema } from "@/lib/validators/master"

// 동기 카드는 도감 + 캐릭터 상세(추천 무기)에 노출 → 상세 페이지는 `motives` 컬렉션 태그를 함께 부착한다
export async function saveMotive(input: unknown): Promise<ActionResult> {
  return runAdminMutation(motiveSchema, input, async ({ supabase }, data) => {
    const id = await saveRow(supabase, "motives", data)
    invalidateTags(["motives", "home"])
    return { ok: true, id }
  })
}

export async function deleteMotive(id: string): Promise<ActionResult> {
  return runAdminMutation(idParam, { id }, async ({ supabase }, d) => {
    await deleteRow(supabase, "motives", d.id)
    invalidateTags(["motives", "home"])
    return { ok: true }
  })
}
