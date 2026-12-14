import { diffRow } from "@/lib/automation/diff"
import type { RejectedEntry, RowEntry } from "@/lib/automation/payload"
import { SUPPORTED_TABLES } from "@/lib/automation/schema"
import { ROW_SCHEMAS, type MasterTable } from "@/lib/validators/backup"
import { evaluateCatalystPlan } from "@/lib/validators/catalyst"
import { findCycleNodes } from "@/lib/validators/tree"

type Row = Record<string, unknown>

/** DB 조회/ID 생성 의존성 (테스트에서 대체) */
export type Lookups = {
  findExisting(table: MasterTable, field: string, values: string[]): Promise<Row[]>
  characterIdsBySlug(slugs: string[]): Promise<Map<string, string>>
  catalystsBySlug(slugs: string[]): Promise<Map<string, { id: string; cost: number }>>
  catalystCostsById(ids: string[]): Promise<Map<string, number>>
  newId(): string
}

export type ResolveResult = { tables: Partial<Record<MasterTable, RowEntry[]>>; rejected: RejectedEntry[] }

const NATURAL_FIELD: Partial<Record<MasterTable, string>> = { redeem_codes: "code", glossary_terms: "term_ko" }
const naturalField = (t: MasterTable) => NATURAL_FIELD[t] ?? "slug"

const isObj = (v: unknown): v is Row => !!v && typeof v === "object" && !Array.isArray(v)
const strs = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [])

/** LLM이 "없음"을 null/""/[]로 채워도 기존 값을 덮어쓰지 않도록 제거 */
export function compact(o: Row): Row {
  const out: Row = {}
  for (const [k, v] of Object.entries(o)) {
    if (v === null || v === undefined || v === "") continue
    if (Array.isArray(v) && v.length === 0) continue
    if (isObj(v) && Object.keys(compact(v)).length === 0) continue
    out[k] = isObj(v) ? compact(v) : v
  }
  return out
}

function zodMessages(error: { issues: { path: PropertyKey[]; message: string }[] }): string[] {
  return error.issues.slice(0, 5).map((i) => `${i.path.map(String).join(".") || "(행)"}: ${i.message}`)
}

function keyOf(table: MasterTable, raw: Row): string | null {
  const v = raw[naturalField(table)]
  if (typeof v !== "string" || !v.trim()) return null
  const k = v.trim()
  return table === "redeem_codes" ? k.toUpperCase() : k
}

/** 단순 테이블: 기존 행과 병합 → Zod 검증 → Diff */
function finalize(table: MasterTable, candidate: Row, existing: Row | undefined, label: string): { entry?: RowEntry; rejected?: RejectedEntry; same?: true } {
  const schema = ROW_SCHEMAS[table]
  const merged = existing ? { ...existing, ...candidate } : candidate
  const parsed = schema.safeParse(merged)
  if (!parsed.success) return { rejected: { table, label, errors: zodMessages(parsed.error) } }
  const after = parsed.data as Row

  let before: Row | null = null
  if (existing) {
    const b = schema.safeParse(existing)
    before = b.success ? (b.data as Row) : existing
  }
  const diff = diffRow(before, after)
  if (diff.kind === "same") return { same: true }
  return { entry: { row: after, kind: diff.kind === "create" ? "create" : "update", label, changes: diff.changes, warnings: [] } }
}

const PARTY_SCALARS = ["slug", "title", "tier_type", "main_element", "tags", "summary", "pros", "cons"] as const

async function resolveParty(raw: Row, existing: Row | undefined, lk: Lookups, maps: { chars: Map<string, string>; cats: Map<string, { id: string; cost: number }> }): Promise<{ entry?: RowEntry; rejected?: RejectedEntry; same?: true }> {
  const label = String(raw.slug ?? raw.title ?? "(파티)")
  const errors: string[] = []
  const cand: Row = {}
  for (const k of PARTY_SCALARS) if (raw[k] !== undefined) cand[k] = raw[k]

  if (Array.isArray(raw.members)) {
    cand.members = raw.members.filter(isObj).map((m) => {
      const id = maps.chars.get(String(m.character_slug ?? ""))
      if (!id) errors.push(`알 수 없는 캐릭터 slug: ${String(m.character_slug)}`)
      const alts = strs(m.alt_character_slugs).map((s) => {
        const a = maps.chars.get(s)
        if (!a) errors.push(`알 수 없는 대체 캐릭터 slug: ${s}`)
        return a
      })
      return { slot: m.slot, character_id: id, role_label: m.role_label, alt_character_ids: alts.filter(Boolean), alt_note: m.alt_note }
    })
  }
  if (Array.isArray(raw.catalyst_slots)) {
    cand.catalyst_plan = {
      slots: raw.catalyst_slots.filter(isObj).map((s) => ({
        slot: s.slot,
        catalyst_ids: strs(s.catalyst_slugs).map((c) => {
          const m = maps.cats.get(c)
          if (!m) errors.push(`알 수 없는 촉매 slug: ${c}`)
          return m?.id
        }).filter(Boolean),
      })),
    }
  }
  if (Array.isArray(raw.rotation)) {
    cand.rotation_timeline = raw.rotation.filter(isObj).map((r) => {
      const id = maps.chars.get(String(r.character_slug ?? ""))
      if (!id) errors.push(`로테이션의 알 수 없는 캐릭터 slug: ${String(r.character_slug)}`)
      return { step: r.step, character_id: id, action: r.action, trigger_note: r.trigger_note, duration_sec: r.duration_sec }
    })
  }
  if (errors.length) return { rejected: { table: "party_presets", label, errors: [...new Set(errors)].slice(0, 8) } }

  const res = finalize("party_presets", compact(cand), existing, label)
  if (!res.entry) return res

  // 촉매 규칙: 슬롯당 ≤ 3, 합계 ≤ 14 (DB 트리거와 동일 규칙)
  const plan = res.entry.row.catalyst_plan as { slots?: { slot: number; catalyst_ids: string[] }[] } | undefined
  if (plan?.slots?.length) {
    const costById = new Map<string, number>([...maps.cats.values()].map((c) => [c.id, c.cost]))
    const missing = [...new Set(plan.slots.flatMap((s) => s.catalyst_ids))].filter((id) => !costById.has(id))
    if (missing.length) for (const [id, cost] of await lk.catalystCostsById(missing)) costById.set(id, cost)
    const ev = evaluateCatalystPlan({ slots: plan.slots }, costById)
    if (!ev.ok) return { rejected: { table: "party_presets", label, errors: ev.errors } }
    ;(res.entry.row.catalyst_plan as Row).total_cost = ev.totalCost
  }
  return res
}

function resolveCase(raw: Row, existingSlugs: Set<string>, lk: Lookups): { tables: Partial<Record<MasterTable, RowEntry[]>>; rejected?: RejectedEntry } {
  const slug = String(raw.slug ?? "")
  const label = slug || String(raw.title ?? "(사건)")
  const fail = (...errors: string[]) => ({ tables: {}, rejected: { table: "story_cases", label, errors } })
  if (existingSlugs.has(slug)) return fail("이미 존재하는 사건(slug)입니다. 기존 사건은 어드민에서 직접 수정하세요.")

  const nodes = (Array.isArray(raw.nodes) ? raw.nodes : []).filter(isObj)
  const clues = (Array.isArray(raw.clues) ? raw.clues : []).filter(isObj)
  if (nodes.length === 0) return fail("분기 노드가 없습니다.")

  const caseId = lk.newId()
  const nodeIds = new Map<string, string>()
  const clueIds = new Map<string, string>()
  const errors: string[] = []
  for (const n of nodes) {
    const k = String(n.key ?? "")
    if (!k || nodeIds.has(k)) errors.push(`노드 key가 비었거나 중복됨: ${k || "(빈 값)"}`)
    else nodeIds.set(k, lk.newId())
  }
  for (const c of clues) {
    const k = String(c.key ?? "")
    if (!k || clueIds.has(k)) errors.push(`단서 key가 비었거나 중복됨: ${k || "(빈 값)"}`)
    else clueIds.set(k, lk.newId())
  }

  const caseRow: Row = compact({ id: caseId, slug, chapter_code: raw.chapter_code, title: raw.title, case_type: raw.case_type, summary: raw.summary })
  const nodeRows = nodes.map((n, i) => {
    const parentKey = typeof n.parent_key === "string" && n.parent_key ? n.parent_key : null
    if (parentKey && !nodeIds.has(parentKey)) errors.push(`알 수 없는 parent_key: ${parentKey}`)
    const req = strs(n.required_clue_keys).map((k) => {
      const id = clueIds.get(k)
      if (!id) errors.push(`알 수 없는 단서 key: ${k}`)
      return id
    })
    return compact({
      id: nodeIds.get(String(n.key)), case_id: caseId, parent_node_id: parentKey ? nodeIds.get(parentKey) : null, node_type: n.node_type,
      title: n.title, choice_label: n.choice_label, required_clue_ids: req.filter(Boolean), outcome_summary: n.outcome_summary,
      reward_note: n.reward_note, is_missable: n.is_missable, sort_order: i + 1,
    })
  })
  const clueRows = clues.map((c, i) =>
    compact({ id: clueIds.get(String(c.key)), case_id: caseId, title: c.title, clue_type: c.clue_type, description: c.description, location_hint: c.location_hint, sort_order: i + 1 }),
  )

  const cyc = findCycleNodes(nodeRows.map((r) => ({ id: String(r.id), parent_node_id: (r.parent_node_id as string | undefined) ?? null })))
  if (cyc.length) errors.push(`분기 트리에 순환이 있습니다 (노드 ${cyc.length}개)`)
  if (errors.length) return fail(...[...new Set(errors)].slice(0, 8))

  const out: Partial<Record<MasterTable, RowEntry[]>> = {}
  const push = (table: MasterTable, row: Row, rowLabel: string): string[] => {
    const p = ROW_SCHEMAS[table].safeParse(row)
    if (!p.success) return zodMessages(p.error).map((m) => `${rowLabel}: ${m}`)
    const after = p.data as Row
    ;(out[table] ??= []).push({ row: after, kind: "create", label: rowLabel, changes: diffRow(null, after).changes, warnings: [] })
    return []
  }
  const zerrs = [
    ...push("story_cases", caseRow, label),
    ...clueRows.flatMap((r) => push("story_clues", r, `단서 ${String(r.title)}`)),
    ...nodeRows.flatMap((r) => push("story_nodes", r, `노드 ${String(r.title)}`)),
  ]
  if (zerrs.length) return fail(...zerrs.slice(0, 8))
  return { tables: out }
}

/**
 * LLM 추출 결과 → DB 형식 행 (slug/key 참조 해석) → Zod 무결성 검증 → 기존 행 대비 Diff.
 * 통과한 항목만 tables에, 실패한 항목은 사유와 함께 rejected에 담는다.
 */
export async function resolveExtraction(raw: Record<string, unknown>, allowed: readonly MasterTable[], lk: Lookups): Promise<ResolveResult> {
  const tables: ResolveResult["tables"] = {}
  const rejected: RejectedEntry[] = []
  const add = (table: MasterTable, e: RowEntry) => (tables[table] ??= []).push(e)

  for (const table of allowed) {
    if (!SUPPORTED_TABLES.includes(table)) continue
    const list = raw[table]
    if (!Array.isArray(list) || list.length === 0) continue
    const items = list.filter(isObj).slice(0, 200)

    if (table === "story_cases") {
      const slugs = items.map((r) => keyOf(table, r)).filter((k): k is string => !!k)
      const ex = new Set((await lk.findExisting(table, "slug", slugs)).map((r) => String(r.slug)))
      for (const item of items) {
        const r = resolveCase(item, ex, lk)
        if (r.rejected) rejected.push(r.rejected)
        for (const [t, entries] of Object.entries(r.tables)) for (const e of entries ?? []) add(t as MasterTable, e)
      }
      continue
    }

    const field = naturalField(table)
    const keys = items.map((r) => keyOf(table, r)).filter((k): k is string => !!k)
    const existingRows = keys.length ? await lk.findExisting(table, field, keys) : []
    const existing = new Map(existingRows.map((r) => [String(r[field]), r]))

    let maps = { chars: new Map<string, string>(), cats: new Map<string, { id: string; cost: number }>() }
    if (table === "party_presets") {
      const cs = new Set<string>()
      const ks = new Set<string>()
      for (const p of items) {
        for (const m of (Array.isArray(p.members) ? p.members : []).filter(isObj)) {
          cs.add(String(m.character_slug))
          strs(m.alt_character_slugs).forEach((x) => cs.add(x))
        }
        for (const r of (Array.isArray(p.rotation) ? p.rotation : []).filter(isObj)) cs.add(String(r.character_slug))
        for (const s of (Array.isArray(p.catalyst_slots) ? p.catalyst_slots : []).filter(isObj)) strs(s.catalyst_slugs).forEach((x) => ks.add(x))
      }
      maps = { chars: await lk.characterIdsBySlug([...cs]), cats: await lk.catalystsBySlug([...ks]) }
    }

    for (const item of items) {
      const key = keyOf(table, item)
      const label = key ?? String(item.title ?? item.name_ko ?? "(키 없음)")
      if (!key) {
        rejected.push({ table, label, errors: [`${field}가 없습니다.`] })
        continue
      }
      const ex = existing.get(key)
      const res =
        table === "party_presets"
          ? await resolveParty(item, ex, lk, maps)
          : finalize(table, compact({ ...item, [field]: key }), ex, label)
      if (res.entry) add(table, res.entry)
      else if (res.rejected) rejected.push(res.rejected)
    }
  }
  return { tables, rejected }
}
