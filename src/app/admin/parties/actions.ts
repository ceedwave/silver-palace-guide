"use server"

import type { ActionResult } from "@/lib/admin/action-result"
import { deleteRow, getSlug, saveRow } from "@/lib/admin/crud"
import { invalidateTags, runAdminMutation, unwrap } from "@/lib/admin/mutation"
import { entityTags } from "@/lib/cache-tags"
import { evaluateCatalystPlan } from "@/lib/validators/catalyst"
import { idParam } from "@/lib/validators/common"
import { partyPresetSchema } from "@/lib/validators/master"

export async function saveParty(input: unknown): Promise<ActionResult> {
  return runAdminMutation(partyPresetSchema, input, async ({ supabase }, data) => {
    // 1) 촉매 14코스트 · 슬롯당 3개 재검증 (클라이언트 → 서버 → DB 트리거 3중)
    const catalystIds = [...new Set(data.catalyst_plan.slots.flatMap((s) => s.catalyst_ids))]
    const costs = catalystIds.length
      ? unwrap(await supabase.from("catalysts").select("id, cost").in("id", catalystIds))
      : []
    const evaluation = evaluateCatalystPlan(data.catalyst_plan, new Map(costs.map((c) => [c.id, c.cost])))
    if (!evaluation.ok) return { ok: false, error: evaluation.errors.join(" ") }

    // 2) 멤버 · 대체 캐릭터 존재 확인
    const characterIds = [...new Set(data.members.flatMap((m) => [m.character_id, ...m.alt_character_ids]))]
    const found = unwrap(await supabase.from("characters").select("id").in("id", characterIds))
    if (found.length !== characterIds.length) return { ok: false, error: "존재하지 않는 캐릭터가 포함되어 있습니다." }

    const oldSlug = await getSlug(supabase, "party_presets", data.id)
    const id = await saveRow(supabase, "party_presets", {
      ...data,
      members: [...data.members].sort((a, b) => a.slot - b.slot),
      catalyst_plan: { total_cost: evaluation.totalCost, slots: data.catalyst_plan.slots.filter((s) => s.catalyst_ids.length) },
      rotation_timeline: data.rotation_timeline.map((s, i) => ({ ...s, step: i + 1 })),
    })
    invalidateTags([...entityTags("parties", "party", data.slug, oldSlug), "home"])
    return { ok: true, id }
  })
}

export async function deleteParty(id: string): Promise<ActionResult> {
  return runAdminMutation(idParam, { id }, async ({ supabase }, d) => {
    const slug = await getSlug(supabase, "party_presets", d.id)
    await deleteRow(supabase, "party_presets", d.id)
    invalidateTags([...entityTags("parties", "party", slug), "home"])
    return { ok: true }
  })
}
