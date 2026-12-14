import type { FieldChange } from "@/lib/automation/diff"
import type { MasterTable } from "@/lib/validators/backup"

/** automation_runs.extracted_payload 형식 (트랙 A/B 공용 필드는 선택) */
export type RowEntry = {
  /** 검증 통과한 DB 형식 행 (Zod 출력) */
  row: Record<string, unknown>
  kind: "create" | "update"
  /** 사람이 읽는 이름 (slug/code/title) */
  label: string
  changes: FieldChange[]
  warnings: string[]
}
export type RejectedEntry = { table: string; label: string; errors: string[] }

export type TrackBPayload = {
  version: 1
  source_id: string
  source_name: string
  source_hash: string
  model: string | null
  tables: Partial<Record<MasterTable, RowEntry[]>>
  rejected: RejectedEntry[]
  decision?: { kind: "approved" | "scheduled" | "rejected"; at: string; by?: string; publish_at?: string | null; note?: string | null }
}

export type TrackAPayload = { checked_until?: string; expired_codes?: string[]; tags?: string[]; items?: { table: string; slug: string; publish_at: string }[] }

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v)

/** 저장된 payload를 방어적으로 파싱 (손상 시 null) */
export function parseTrackBPayload(json: unknown): TrackBPayload | null {
  if (!isObj(json) || json.version !== 1 || !isObj(json.tables) || typeof json.source_hash !== "string") return null
  const tables: TrackBPayload["tables"] = {}
  for (const [t, entries] of Object.entries(json.tables)) {
    if (!Array.isArray(entries)) continue
    tables[t as MasterTable] = entries.filter(isObj).map((e) => ({
      row: isObj(e.row) ? e.row : {},
      kind: e.kind === "update" ? "update" : "create",
      label: typeof e.label === "string" ? e.label : "(이름 없음)",
      changes: Array.isArray(e.changes) ? (e.changes.filter(isObj) as unknown as FieldChange[]) : [],
      warnings: Array.isArray(e.warnings) ? e.warnings.filter((w): w is string => typeof w === "string") : [],
    }))
  }
  return {
    version: 1,
    source_id: String(json.source_id ?? ""),
    source_name: String(json.source_name ?? ""),
    source_hash: json.source_hash,
    model: typeof json.model === "string" ? json.model : null,
    tables,
    rejected: Array.isArray(json.rejected) ? (json.rejected.filter(isObj) as unknown as RejectedEntry[]) : [],
    decision: isObj(json.decision) ? (json.decision as TrackBPayload["decision"]) : undefined,
  }
}

export function countEntries(p: TrackBPayload): number {
  return Object.values(p.tables).reduce((n, list) => n + (list?.length ?? 0), 0)
}
