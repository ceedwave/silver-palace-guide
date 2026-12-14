"use server"

import type { ActionResult } from "@/lib/admin/action-result"
import { DbError, invalidateTags, runAdminMutation } from "@/lib/admin/mutation"
import { caseTag, characterTag, COLLECTION_TAGS, partyTag } from "@/lib/cache-tags"
import type { createClient } from "@/lib/supabase/server"
import {
  backupSchema,
  MASTER_TABLES,
  NATURAL_KEYS,
  ROW_SCHEMAS,
  type MasterTable,
} from "@/lib/validators/backup"
import { findCycleNodes } from "@/lib/validators/tree"

type Client = Awaited<ReturnType<typeof createClient>>
type Row = Record<string, unknown> & { id?: string }

export type ImportTableReport = { table: MasterTable; total: number; valid: number; errors: { index: number; message: string }[] }
export type ImportReport = { tables: ImportTableReport[]; blocking: number; applied?: Partial<Record<MasterTable, number>> }

const CHUNK = 500
const MAX_ERRORS_PER_TABLE = 20

/** 스키마 + 참조 무결성 검증 (DB 쓰기 없음) */
async function validateBackup(supabase: Client, tables: Partial<Record<MasterTable, unknown[]>>) {
  const valid = new Map<MasterTable, Row[]>()
  const reports: ImportTableReport[] = []

  for (const table of MASTER_TABLES) {
    const rows = tables[table]
    if (!rows?.length) continue
    const report: ImportTableReport = { table, total: rows.length, valid: 0, errors: [] }
    const ok: Row[] = []
    rows.forEach((raw, index) => {
      const parsed = ROW_SCHEMAS[table].safeParse(raw)
      if (parsed.success) ok.push(parsed.data as Row)
      else if (report.errors.length < MAX_ERRORS_PER_TABLE) {
        const issue = parsed.error.issues[0]
        report.errors.push({ index, message: `${issue.path.join(".") || "(행)"}: ${issue.message}` })
      } else report.errors.push({ index, message: "…" })
    })
    report.valid = ok.length
    valid.set(table, ok)
    reports.push(report)
  }

  // story_nodes: 자기참조 FK 사전 검증 (부모 존재 + 순환 없음)
  const nodes = valid.get("story_nodes")
  if (nodes?.length) {
    const report = reports.find((r) => r.table === "story_nodes")!
    const payloadIds = new Set(nodes.map((n) => n.id).filter(Boolean) as string[])
    const caseIds = [...new Set(nodes.map((n) => n.case_id as string))]
    const { data: dbNodes } = await supabase.from("story_nodes").select("id, parent_node_id").in("case_id", caseIds)
    const dbIds = new Set((dbNodes ?? []).map((n) => n.id))

    nodes.forEach((n, index) => {
      const parent = n.parent_node_id as string | null
      if (parent && !payloadIds.has(parent) && !dbIds.has(parent)) {
        report.errors.push({ index, message: `parent_node_id(${parent.slice(0, 8)}…)가 페이로드와 DB 어디에도 없습니다.` })
      }
    })
    const merged = new Map((dbNodes ?? []).map((n) => [n.id, n.parent_node_id]))
    for (const n of nodes) if (n.id) merged.set(n.id, (n.parent_node_id as string | null) ?? null)
    const cyclic = findCycleNodes([...merged].map(([id, parent_node_id]) => ({ id, parent_node_id })))
    if (cyclic.length) report.errors.push({ index: -1, message: `순환 연결된 노드 ${cyclic.length}개: ${cyclic.slice(0, 3).join(", ")}` })
  }

  const blocking = reports.reduce((sum, r) => sum + r.errors.length, 0)
  return { valid, report: { tables: reports, blocking } satisfies ImportReport }
}

export async function previewImport(input: unknown): Promise<ActionResult<ImportReport>> {
  return runAdminMutation(backupSchema, input, async ({ supabase }, backup) => {
    const { report } = await validateBackup(supabase, backup.tables)
    return { ok: true, data: report }
  })
}

async function upsertChunks(supabase: Client, table: MasterTable, rows: Row[], onConflict?: string) {
  for (let i = 0; i < rows.length; i += CHUNK) {
    const chunk = rows.slice(i, i + CHUNK)
    const q = supabase.from(table)
    const { error } = onConflict ? await q.upsert(chunk as never, { onConflict }) : await q.insert(chunk as never)
    if (error) throw new DbError({ ...error, message: `[${table}] ${error.message}` })
  }
}

async function writeTable(supabase: Client, table: MasterTable, rows: Row[]) {
  const withId = rows.filter((r) => r.id)
  const withoutId = rows.filter((r) => !r.id)

  if (table === "story_nodes") {
    // 2-pass: ① id 있는 노드를 부모 없이 모두 Upsert → ② 부모 연결 복원 + id 없는 노드 INSERT
    await upsertChunks(supabase, table, withId.map((r) => ({ ...r, parent_node_id: null })), "id")
    await upsertChunks(supabase, table, withId.filter((r) => r.parent_node_id), "id")
    if (withoutId.length) await upsertChunks(supabase, table, withoutId)
    return
  }

  if (withId.length) await upsertChunks(supabase, table, withId, "id")
  if (withoutId.length) await upsertChunks(supabase, table, withoutId, NATURAL_KEYS[table])
}

/** 임포트 대상과 관련된 엔티티 캐시 태그 수집 */
async function collectTags(supabase: Client, valid: Map<MasterTable, Row[]>): Promise<string[]> {
  const tags = new Set<string>(COLLECTION_TAGS)
  const slugsOf = (t: MasterTable) => (valid.get(t) ?? []).map((r) => r.slug as string)
  slugsOf("characters").forEach((s) => tags.add(characterTag(s)))
  slugsOf("party_presets").forEach((s) => tags.add(partyTag(s)))
  slugsOf("story_cases").forEach((s) => tags.add(caseTag(s)))

  const characterIds = new Set<string>()
  for (const t of ["character_motive_recs", "character_materials", "character_equipment_recs"] as const) {
    for (const r of valid.get(t) ?? []) characterIds.add(r.character_id as string)
  }
  const caseIds = new Set<string>()
  for (const t of ["story_nodes", "story_clues"] as const) for (const r of valid.get(t) ?? []) caseIds.add(r.case_id as string)

  if (characterIds.size) {
    const { data } = await supabase.from("characters").select("slug").in("id", [...characterIds])
    data?.forEach((c) => tags.add(characterTag(c.slug)))
  }
  if (caseIds.size) {
    const { data } = await supabase.from("story_cases").select("slug").in("id", [...caseIds])
    data?.forEach((c) => tags.add(caseTag(c.slug)))
  }
  return [...tags]
}

export async function applyImport(input: unknown): Promise<ActionResult<ImportReport>> {
  return runAdminMutation(backupSchema, input, async ({ supabase }, backup) => {
    const { valid, report } = await validateBackup(supabase, backup.tables)
    if (report.blocking > 0) return { ok: false, error: `검증 오류 ${report.blocking}건이 있어 임포트하지 않았습니다. 미리보기에서 확인해 주세요.` }

    const applied: Partial<Record<MasterTable, number>> = {}
    try {
      for (const table of MASTER_TABLES) {
        const rows = valid.get(table)
        if (!rows?.length) continue
        await writeTable(supabase, table, rows)
        applied[table] = rows.length
      }
    } finally {
      // 부분 반영되었더라도 캐시는 갱신
      if (Object.keys(applied).length) invalidateTags(await collectTags(supabase, valid))
    }
    return { ok: true, data: { ...report, applied } }
  })
}
