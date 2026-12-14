import type { SupabaseClient } from "@supabase/supabase-js"

import { parseTrackBPayload, type RowEntry } from "@/lib/automation/payload"
import { tagsForTables } from "@/lib/automation/tags"
import { MASTER_TABLES, NATURAL_KEYS, ROW_SCHEMAS, type MasterTable } from "@/lib/validators/backup"
import type { Database } from "@/types/database"

type Row = Record<string, unknown>
const STATUS_TABLES = new Set<MasterTable>(["characters", "motives", "party_presets", "story_cases", "equipment_sets", "epiphanies", "catalysts"])
const PUBLISH_META_TABLES = new Set<MasterTable>(["characters", "motives", "party_presets", "story_cases"])

export type ApprovalMode = { kind: "now" } | { kind: "scheduled"; publishAt: string }

/** 승인 시 행에 공개 상태를 입힌다 (status 컬럼이 있는 테이블만) */
export function withPublishState(table: MasterTable, row: Row, mode: ApprovalMode, sourceHash: string): Row {
  const out: Row = { ...row }
  if (STATUS_TABLES.has(table)) {
    out.status = "published"
    if (PUBLISH_META_TABLES.has(table)) {
      out.publish_at = mode.kind === "scheduled" ? mode.publishAt : null
      out.source_hash = sourceHash
    }
  }
  return out
}

/** 저장된 payload를 다시 Zod로 검증해 승인 대상 행을 FK 순서대로 반환 (payload 변조 방어) */
export function collectApprovalRows(payloadJson: unknown, mode: ApprovalMode): { rows: Map<MasterTable, Row[]>; errors: string[]; sourceHash: string } | null {
  const payload = parseTrackBPayload(payloadJson)
  if (!payload) return null
  const rows = new Map<MasterTable, Row[]>()
  const errors: string[] = []
  for (const table of MASTER_TABLES) {
    const entries: RowEntry[] | undefined = payload.tables[table]
    if (!entries?.length) continue
    const list: Row[] = []
    for (const e of entries) {
      const p = ROW_SCHEMAS[table].safeParse(e.row)
      if (!p.success) errors.push(`${table}/${e.label}: ${p.error.issues[0]?.message ?? "검증 실패"}`)
      else list.push(withPublishState(table, p.data as Row, mode, payload.source_hash))
    }
    rows.set(table, list)
  }
  return { rows, errors, sourceHash: payload.source_hash }
}

type Db = SupabaseClient<Database>

async function upsert(db: Db, table: MasterTable, rows: Row[], onConflict: string) {
  if (!rows.length) return
  const { error } = await db.from(table).upsert(rows as never, { onConflict })
  if (error) throw Object.assign(new Error(`[${table}] ${error.message}`), { pg: error })
}

/** 마스터 테이블 반영 (RLS 클라이언트 = 관리자 세션). story_nodes는 부모 FK 때문에 2-pass */
export async function writeApprovedRows(db: Db, rows: Map<MasterTable, Row[]>) {
  for (const table of MASTER_TABLES) {
    const list = rows.get(table)
    if (!list?.length) continue
    const withId = list.filter((r) => r.id)
    const withoutId = list.filter((r) => !r.id)
    if (table === "story_nodes") {
      await upsert(db, table, withId.map((r) => ({ ...r, parent_node_id: null })), "id")
      await upsert(db, table, withId.filter((r) => r.parent_node_id), "id")
      continue
    }
    await upsert(db, table, withId, "id")
    const key = NATURAL_KEYS[table]
    if (withoutId.length) await upsert(db, table, withoutId, key ?? "id")
  }
}

export function tagsOf(rows: Map<MasterTable, Row[]>): string[] {
  return tagsForTables(Object.fromEntries(rows))
}
