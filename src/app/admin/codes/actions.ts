"use server"

import type { ActionResult } from "@/lib/admin/action-result"
import { deleteRow, saveRow } from "@/lib/admin/crud"
import { invalidateTags, runAdminMutation } from "@/lib/admin/mutation"
import { idParam } from "@/lib/validators/common"
import { bannerSchema, glossaryTermSchema, redeemCodeSchema } from "@/lib/validators/master"

export async function saveRedeemCode(input: unknown): Promise<ActionResult> {
  return runAdminMutation(redeemCodeSchema, input, async ({ supabase }, data) => {
    const id = await saveRow(supabase, "redeem_codes", data)
    invalidateTags(["codes", "home"])
    return { ok: true, id }
  })
}

export async function saveBanner(input: unknown): Promise<ActionResult> {
  return runAdminMutation(bannerSchema, input, async ({ supabase }, data) => {
    const id = await saveRow(supabase, "banners", data)
    invalidateTags(["banners", "home"])
    return { ok: true, id }
  })
}

export async function saveGlossaryTerm(input: unknown): Promise<ActionResult> {
  return runAdminMutation(glossaryTermSchema, input, async ({ supabase }, data) => {
    const id = await saveRow(supabase, "glossary_terms", data)
    invalidateTags(["glossary"])
    return { ok: true, id }
  })
}

const TABLE_TAGS = {
  redeem_codes: ["codes", "home"],
  banners: ["banners", "home"],
  glossary_terms: ["glossary"],
} as const

export async function deleteCodesItem(table: keyof typeof TABLE_TAGS, id: string): Promise<ActionResult> {
  return runAdminMutation(idParam, { id }, async ({ supabase }, d) => {
    if (!(table in TABLE_TAGS)) return { ok: false, error: "잘못된 대상입니다." }
    await deleteRow(supabase, table, d.id)
    invalidateTags(TABLE_TAGS[table])
    return { ok: true }
  })
}
