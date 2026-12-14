"use server"

import { refresh } from "next/cache"

import type { ActionResult } from "@/lib/admin/action-result"
import { runAdminMutation, unwrap } from "@/lib/admin/mutation"
import { reportUpdateSchema } from "@/lib/validators/master"

export async function updateReport(input: unknown): Promise<ActionResult> {
  return runAdminMutation(reportUpdateSchema, input, async ({ supabase }, { id, ...patch }) => {
    unwrap(await supabase.from("issue_reports").update(patch).eq("id", id).select("id").single())
    refresh()
    return { ok: true, id }
  })
}
