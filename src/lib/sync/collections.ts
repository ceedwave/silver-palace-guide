/** 동기화 컬렉션 정의: 로컬 값 ↔ DB 행 변환. 항목 단위(PK) Upsert 키를 정의한다. */

export type CollectionName =
  | "roster"
  | "materials"
  | "checklists"
  | "nodeStates"
  | "clueStates"
  | "caseNotes"
  | "customCases"
  | "partyBuilds"

type Row = Record<string, unknown>

export type CollectionDef = {
  table: string
  /** user_id 외 PK 컬럼 (조회·삭제 키) */
  keyCol: string
  /** PostgREST upsert onConflict 대상 (단일 UUID PK 테이블은 'id', 복합 PK 테이블은 'user_id,<keyCol>') */
  onConflict: string
  /** 다른 기기의 삭제까지 반영하는 컬렉션 (재동기화 때 전체 조회로 ID 대조) */
  deletable: boolean
  /** 변경 후 업로드까지 대기(ms) — 메모성 데이터는 500ms 디바운스 */
  debounceMs: number
  /** 값 → 업로드 행 (user_id, 키 컬럼 제외) */
  toRow: (v: never) => Row
  /** DB 행 → 값 */
  fromRow: (row: Row) => unknown
}

const def = <V>(
  d: Omit<CollectionDef, "toRow" | "fromRow" | "onConflict"> & {
    onConflict?: string
    toRow: (v: V) => Row
    fromRow: (row: Row) => V
  },
): CollectionDef =>
  ({
    ...d,
    onConflict: d.onConflict ?? (d.keyCol === "id" ? "id" : `user_id,${d.keyCol}`),
  }) as unknown as CollectionDef

export type RosterValue = {
  owned: boolean
  constellation: number
  current_level: number
  target_level: number
  skill_levels: { basic: number; active: number; ult: number }
  target_skills: { basic: number; active: number; ult: number }
  equipped_motive_id: string | null
}
export type ChecklistValue = { completed: boolean; reset_bucket: string | null }
export type NodeStateValue = { case_id: string; state: "selected" | "visited" | "completed" }
export type ClueStateValue = { case_id: string; collected: boolean; suspect_tag: string | null; personal_note: string | null }
export type CaseNoteValue = { hypothesis_md: string; spoiler_unlocked: boolean }
export type CustomCaseValue = {
  title: string
  chapter_tag: string | null
  nodes_json: unknown
  edges_json: unknown
  clues_json: unknown
  hypothesis_md: string
}
export type PartyBuildValue = { share_code: string; title: string; members: unknown; catalyst_plan: unknown; is_public: boolean }

export type CollectionValues = {
  roster: RosterValue
  materials: number
  checklists: ChecklistValue
  nodeStates: NodeStateValue
  clueStates: ClueStateValue
  caseNotes: CaseNoteValue
  customCases: CustomCaseValue
  partyBuilds: PartyBuildValue
}

const skills = (v: unknown, fallback: number) => {
  const o = (v && typeof v === "object" ? v : {}) as Record<string, unknown>
  const n = (x: unknown) => (typeof x === "number" && Number.isFinite(x) ? x : fallback)
  return { basic: n(o.basic), active: n(o.active), ult: n(o.ult) }
}

export const COLLECTIONS: Record<CollectionName, CollectionDef> = {
  roster: def<RosterValue>({
    table: "user_roster",
    keyCol: "character_id",
    deletable: false,
    debounceMs: 300,
    toRow: (v) => ({ ...v }),
    fromRow: (r) => ({
      owned: r.owned !== false,
      constellation: Number(r.constellation ?? 0),
      current_level: Number(r.current_level ?? 1),
      target_level: Number(r.target_level ?? 80),
      skill_levels: skills(r.skill_levels, 1),
      target_skills: skills(r.target_skills, 8),
      equipped_motive_id: (r.equipped_motive_id as string | null) ?? null,
    }),
  }),
  materials: def<number>({
    table: "user_materials",
    keyCol: "material_id",
    deletable: false,
    debounceMs: 500,
    toRow: (v) => ({ owned_quantity: Math.max(0, Math.floor(v)) }),
    fromRow: (r) => Number(r.owned_quantity ?? 0),
  }),
  checklists: def<ChecklistValue>({
    table: "user_checklists",
    keyCol: "checklist_key",
    deletable: false,
    debounceMs: 150,
    toRow: (v) => ({ completed: v.completed, reset_bucket: v.reset_bucket }),
    fromRow: (r) => ({ completed: r.completed === true, reset_bucket: (r.reset_bucket as string | null) ?? null }),
  }),
  nodeStates: def<NodeStateValue>({
    table: "user_story_node_states",
    keyCol: "node_id",
    deletable: true,
    debounceMs: 150,
    toRow: (v) => ({ case_id: v.case_id, state: v.state }),
    fromRow: (r) => ({ case_id: String(r.case_id), state: r.state as NodeStateValue["state"] }),
  }),
  clueStates: def<ClueStateValue>({
    table: "user_clue_states",
    keyCol: "clue_id",
    deletable: true,
    debounceMs: 500,
    toRow: (v) => ({ case_id: v.case_id, collected: v.collected, suspect_tag: v.suspect_tag, personal_note: v.personal_note }),
    fromRow: (r) => ({
      case_id: String(r.case_id),
      collected: r.collected === true,
      suspect_tag: (r.suspect_tag as string | null) ?? null,
      personal_note: (r.personal_note as string | null) ?? null,
    }),
  }),
  caseNotes: def<CaseNoteValue>({
    table: "user_case_notes",
    keyCol: "case_id",
    deletable: false,
    debounceMs: 500,
    toRow: (v) => ({ hypothesis_md: v.hypothesis_md, spoiler_unlocked: v.spoiler_unlocked }),
    fromRow: (r) => ({ hypothesis_md: String(r.hypothesis_md ?? ""), spoiler_unlocked: r.spoiler_unlocked === true }),
  }),
  customCases: def<CustomCaseValue>({
    table: "user_custom_cases",
    keyCol: "id",
    deletable: true,
    debounceMs: 500,
    toRow: (v) => ({
      title: v.title,
      chapter_tag: v.chapter_tag,
      nodes_json: v.nodes_json,
      edges_json: v.edges_json,
      clues_json: v.clues_json,
      hypothesis_md: v.hypothesis_md,
    }),
    fromRow: (r) => ({
      title: String(r.title ?? ""),
      chapter_tag: (r.chapter_tag as string | null) ?? null,
      nodes_json: r.nodes_json ?? [],
      edges_json: r.edges_json ?? [],
      clues_json: r.clues_json ?? [],
      hypothesis_md: String(r.hypothesis_md ?? ""),
    }),
  }),
  partyBuilds: def<PartyBuildValue>({
    table: "user_party_builds",
    keyCol: "id",
    deletable: true,
    debounceMs: 300,
    toRow: (v) => ({ share_code: v.share_code, title: v.title, members: v.members, catalyst_plan: v.catalyst_plan, is_public: v.is_public }),
    fromRow: (r) => ({
      share_code: String(r.share_code),
      title: String(r.title ?? ""),
      members: r.members ?? [],
      catalyst_plan: r.catalyst_plan ?? {},
      is_public: r.is_public === true,
    }),
  }),
}

export const COLLECTION_NAMES = Object.keys(COLLECTIONS) as CollectionName[]
