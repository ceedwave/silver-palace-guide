"use server"

import { z } from "zod"

import type { ActionResult } from "@/lib/admin/action-result"
import { deleteRow, getSlug, saveRow } from "@/lib/admin/crud"
import { invalidateTags, runAdminMutation, unwrap } from "@/lib/admin/mutation"
import { caseTag, entityTags } from "@/lib/cache-tags"
import type { createClient } from "@/lib/supabase/server"
import { idParam, uuid } from "@/lib/validators/common"
import { storyCaseSchema, storyClueSchema, storyNodeSchema } from "@/lib/validators/master"
import { wouldCreateCycle } from "@/lib/validators/tree"

type Client = Awaited<ReturnType<typeof createClient>>

export async function saveCase(input: unknown): Promise<ActionResult> {
  return runAdminMutation(storyCaseSchema, input, async ({ supabase }, data) => {
    const oldSlug = await getSlug(supabase, "story_cases", data.id)
    const id = await saveRow(supabase, "story_cases", data)
    invalidateTags(entityTags("cases", "case", data.slug, oldSlug))
    return { ok: true, id }
  })
}

export async function deleteCase(id: string): Promise<ActionResult> {
  return runAdminMutation(idParam, { id }, async ({ supabase }, d) => {
    const slug = await getSlug(supabase, "story_cases", d.id)
    await deleteRow(supabase, "story_cases", d.id)
    invalidateTags(entityTags("cases", "case", slug))
    return { ok: true }
  })
}

async function invalidateCase(supabase: Client, caseId: string) {
  const slug = await getSlug(supabase, "story_cases", caseId)
  invalidateTags(slug ? [caseTag(slug)] : ["cases"])
}

async function caseGraph(supabase: Client, caseId: string) {
  const [nodes, clues] = await Promise.all([
    supabase.from("story_nodes").select("id, parent_node_id, required_clue_ids").eq("case_id", caseId).then(unwrap),
    supabase.from("story_clues").select("id, linked_node_ids").eq("case_id", caseId).then(unwrap),
  ])
  return { nodes, clues }
}

// -------------------------------------------------------------
// 분기 노드
// -------------------------------------------------------------
export async function saveNode(input: unknown): Promise<ActionResult> {
  return runAdminMutation(storyNodeSchema, input, async ({ supabase }, data) => {
    const { nodes, clues } = await caseGraph(supabase, data.case_id)
    const nodeIds = new Set(nodes.map((n) => n.id))
    if (data.id && !nodeIds.has(data.id)) return { ok: false, error: "다른 사건의 노드는 수정할 수 없습니다." }
    if (data.parent_node_id) {
      if (!nodeIds.has(data.parent_node_id)) return { ok: false, error: "부모 노드는 같은 사건에 속해야 합니다." }
      if (data.id && wouldCreateCycle(nodes, data.id, data.parent_node_id)) {
        return { ok: false, error: "순환 연결입니다. 자기 자신이나 자손 노드를 부모로 지정할 수 없습니다." }
      }
    }
    const clueIds = new Set(clues.map((c) => c.id))
    const foreign = data.required_clue_ids.filter((c) => !clueIds.has(c))
    if (foreign.length) return { ok: false, error: "필요 단서는 같은 사건의 단서만 지정할 수 있습니다." }

    const id = await saveRow(supabase, "story_nodes", data)
    await invalidateCase(supabase, data.case_id)
    return { ok: true, id }
  })
}

const caseChild = z.object({ id: uuid, case_id: uuid })

export async function deleteNode(id: string, caseId: string): Promise<ActionResult> {
  return runAdminMutation(caseChild, { id, case_id: caseId }, async ({ supabase }, d) => {
    const { nodes, clues } = await caseGraph(supabase, d.case_id)
    if (!nodes.some((n) => n.id === d.id)) return { ok: false, error: "해당 사건의 노드가 아닙니다." }
    await deleteRow(supabase, "story_nodes", d.id)
    // 자식 노드는 FK ON DELETE SET NULL로 루트 승격. 단서의 연관 노드 배열에서도 제거
    await Promise.all(
      clues
        .filter((c) => c.linked_node_ids.includes(d.id))
        .map((c) =>
          supabase
            .from("story_clues")
            .update({ linked_node_ids: c.linked_node_ids.filter((x) => x !== d.id) })
            .eq("id", c.id)
            .then(({ error }) => {
              if (error) throw new Error(error.message)
            }),
        ),
    )
    await invalidateCase(supabase, d.case_id)
    return { ok: true }
  })
}

// -------------------------------------------------------------
// 단서
// -------------------------------------------------------------
export async function saveClue(input: unknown): Promise<ActionResult> {
  return runAdminMutation(storyClueSchema, input, async ({ supabase }, data) => {
    const { nodes, clues } = await caseGraph(supabase, data.case_id)
    if (data.id && !clues.some((c) => c.id === data.id)) return { ok: false, error: "다른 사건의 단서는 수정할 수 없습니다." }
    const nodeIds = new Set(nodes.map((n) => n.id))
    if (data.linked_node_ids.some((n) => !nodeIds.has(n))) return { ok: false, error: "연관 노드는 같은 사건의 노드만 지정할 수 있습니다." }
    const id = await saveRow(supabase, "story_clues", data)
    await invalidateCase(supabase, data.case_id)
    return { ok: true, id }
  })
}

export async function deleteClue(id: string, caseId: string): Promise<ActionResult> {
  return runAdminMutation(caseChild, { id, case_id: caseId }, async ({ supabase }, d) => {
    const { nodes, clues } = await caseGraph(supabase, d.case_id)
    if (!clues.some((c) => c.id === d.id)) return { ok: false, error: "해당 사건의 단서가 아닙니다." }
    await deleteRow(supabase, "story_clues", d.id)
    await Promise.all(
      nodes
        .filter((n) => n.required_clue_ids.includes(d.id))
        .map((n) =>
          supabase
            .from("story_nodes")
            .update({ required_clue_ids: n.required_clue_ids.filter((x) => x !== d.id) })
            .eq("id", n.id)
            .then(({ error }) => {
              if (error) throw new Error(error.message)
            }),
        ),
    )
    await invalidateCase(supabase, d.case_id)
    return { ok: true }
  })
}
