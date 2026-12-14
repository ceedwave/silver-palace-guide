"use server"

import type { ActionResult } from "@/lib/admin/action-result"
import { deleteRow, saveRow } from "@/lib/admin/crud"
import { invalidateTags, runAdminMutation } from "@/lib/admin/mutation"
import { idParam } from "@/lib/validators/common"
import { materialSchema } from "@/lib/validators/master"

export async function saveMaterial(input: unknown): Promise<ActionResult> {
  return runAdminMutation(materialSchema, input, async ({ supabase }, data) => {
    const id = await saveRow(supabase, "materials", data)
    invalidateTags(["materials"])
    return { ok: true, id }
  })
}

export async function deleteMaterial(id: string): Promise<ActionResult> {
  return runAdminMutation(idParam, { id }, async ({ supabase }, d) => {
    await deleteRow(supabase, "materials", d.id)
    invalidateTags(["materials"])
    return { ok: true }
  })
}
