/**
 * 추리 수첩 순수 로직: 분기 그래프, 도달/활성 경로, 퍼즐 해금, 스포일러 쉴드. (테스트 대상, 외부 의존 없음)
 *
 * 상태 모델 (user_story_node_states.state):
 *  - selected  : 현재 활성 경로 위의 노드
 *  - visited   : 과거에 탐색했지만 지금은 활성 경로가 아닌 노드 (다른 형제를 고르면 selected → visited로 강등, 삭제하지 않음)
 *  - completed : 엔딩 도달 기록 (영구 보존, 다른 분기를 골라도 유지)
 */

export type NodeKind = "scene" | "choice" | "deduction" | "ending"
export type NodeState = "selected" | "visited" | "completed"
export type StateMap = Record<string, { state: NodeState; t: number } | undefined>

export type CaseNode = {
  id: string
  parentId: string | null
  type: NodeKind
  sortOrder: number
  requiredClueIds: string[]
  isSpoiler: boolean
}

export type Graph = {
  nodes: Map<string, CaseNode>
  children: Map<string | null, string[]>
}

export function buildGraph(nodes: readonly CaseNode[]): Graph {
  const map = new Map(nodes.map((n) => [n.id, n]))
  const children = new Map<string | null, string[]>()
  const sorted = [...nodes].sort((a, b) => a.sortOrder - b.sortOrder || a.id.localeCompare(b.id))
  for (const n of sorted) {
    // 부모가 그래프에 없으면 루트로 취급
    const p = n.parentId && map.has(n.parentId) ? n.parentId : null
    const list = children.get(p) ?? []
    list.push(n.id)
    children.set(p, list)
  }
  return { nodes: map, children }
}

const parentOf = (g: Graph, id: string): string | null => {
  const p = g.nodes.get(id)?.parentId ?? null
  return p && g.nodes.has(p) ? p : null
}

/** 루트 → id 순서의 경로 (순환 방어 포함) */
export function chainTo(g: Graph, id: string): string[] {
  const chain: string[] = []
  const seen = new Set<string>()
  let cur: string | null = id
  while (cur && !seen.has(cur) && g.nodes.has(cur)) {
    seen.add(cur)
    chain.push(cur)
    cur = parentOf(g, cur)
  }
  return chain.reverse()
}

function subtree(g: Graph, id: string): string[] {
  const out: string[] = []
  const stack = [id]
  const seen = new Set<string>()
  while (stack.length) {
    const cur = stack.pop()!
    if (seen.has(cur)) continue
    seen.add(cur)
    out.push(cur)
    stack.push(...(g.children.get(cur) ?? []))
  }
  return out
}

export type StateChange = { nodeId: string; state: NodeState }

/**
 * 노드를 "내 선택/도달"로 표시한다.
 *  - 루트부터 대상까지 경로는 selected(대상이 엔딩이면 completed)
 *  - 경로 위 노드의 형제 가지에서 selected였던 노드는 visited로 강등 (기록은 지우지 않음)
 *  - 이미 completed인 엔딩은 어떤 경우에도 강등하지 않는다
 */
export function selectNode(g: Graph, states: StateMap, nodeId: string): StateChange[] {
  const chain = chainTo(g, nodeId)
  if (chain.length === 0) return []
  const changes = new Map<string, NodeState>()
  const chainSet = new Set(chain)

  for (const id of chain) {
    const node = g.nodes.get(id)!
    const isTarget = id === nodeId
    const want: NodeState = isTarget && node.type === "ending" ? "completed" : "selected"
    const cur = states[id]?.state
    if (isTarget || cur !== want) changes.set(id, cur === "completed" ? "completed" : want)

    const siblings = (g.children.get(parentOf(g, id)) ?? []).filter((s) => s !== id && !chainSet.has(s))
    for (const s of siblings) {
      for (const d of subtree(g, s)) {
        if (states[d]?.state === "selected") changes.set(d, "visited")
      }
    }
  }
  return [...changes].map(([nodeId, state]) => ({ nodeId, state }))
}

/** 현재 활성 경로 노드 집합 */
export function activePath(g: Graph, states: StateMap): Set<string> {
  const path = new Set<string>()
  const pick = (ids: string[]): string | null => {
    const byState = (s: NodeState) =>
      ids
        .filter((i) => states[i]?.state === s)
        .sort((a, b) => states[b]!.t - states[a]!.t)[0]
    return byState("selected") ?? byState("completed") ?? null
  }
  let cur = pick(g.children.get(null) ?? [])
  while (cur && !path.has(cur)) {
    path.add(cur)
    cur = pick(g.children.get(cur) ?? [])
  }
  return path
}

export type NodeStatus = "active" | "visited" | "unexplored"
export function nodeStatus(id: string, path: ReadonlySet<string>, states: StateMap): NodeStatus {
  if (path.has(id)) return "active"
  return states[id] ? "visited" : "unexplored"
}

/** 간선(부모→자식) 표시 상태 */
export function edgeStatus(targetId: string, path: ReadonlySet<string>, states: StateMap): NodeStatus {
  return nodeStatus(targetId, path, states)
}

export function isPuzzleUnlocked(requiredClueIds: readonly string[], collected: ReadonlySet<string>): boolean {
  return requiredClueIds.every((id) => collected.has(id))
}

export function missingClues(requiredClueIds: readonly string[], collected: ReadonlySet<string>): string[] {
  return requiredClueIds.filter((id) => !collected.has(id))
}

export type Access = {
  /** 부모가 도달되었거나 루트 → 선택 가능한 후보 */
  reachable: boolean
  /** 필요한 단서가 모자라 잠김 */
  puzzleLocked: boolean
  /** 선택 가능: 도달 가능 + 퍼즐 해금 */
  selectable: boolean
  /** 제목/구조 표시 여부 (스포일러 쉴드) */
  revealed: boolean
  /** 결과·해설 표시 여부 */
  outcomeRevealed: boolean
}

export function nodeAccess(
  g: Graph,
  id: string,
  states: StateMap,
  collected: ReadonlySet<string>,
  opts: { spoilerUnlocked: boolean; caseDefaultSpoiler: boolean },
): Access {
  const node = g.nodes.get(id)
  if (!node) return { reachable: false, puzzleLocked: false, selectable: false, revealed: false, outcomeRevealed: false }
  const parent = parentOf(g, id)
  const reachable = parent === null || !!states[parent]
  const puzzleLocked = !isPuzzleUnlocked(node.requiredClueIds, collected)
  const has = !!states[id]
  const shielded = opts.caseDefaultSpoiler || node.isSpoiler
  const revealed = opts.spoilerUnlocked || has || reachable || !shielded
  const outcomeRevealed = opts.spoilerUnlocked || has
  return { reachable, puzzleLocked, selectable: reachable && !puzzleLocked, revealed, outcomeRevealed }
}

export function endingProgress(g: Graph, states: StateMap): { reached: number; total: number } {
  const endings = [...g.nodes.values()].filter((n) => n.type === "ending")
  return { reached: endings.filter((n) => states[n.id]?.state === "completed").length, total: endings.length }
}

// ── 자동 레이아웃 ─────────────────────────────────────────────

export const NODE_W = 220
export const NODE_H = 170
const GAP_X = 40
const GAP_Y = 50

export type Pos = { x: number; y: number }

/** layout_meta 좌표가 있으면 사용, 없으면 트리 자동 배치 (리프 폭 기준) */
export function layoutGraph(g: Graph, meta: Record<string, Partial<Pos> | undefined> = {}): Map<string, Pos> {
  const out = new Map<string, Pos>()
  const widthOf = new Map<string, number>()
  const seen = new Set<string>()
  const measure = (id: string): number => {
    if (widthOf.has(id)) return widthOf.get(id)!
    if (seen.has(id)) return 1
    seen.add(id)
    const kids = g.children.get(id) ?? []
    const w = kids.length ? kids.reduce((s, k) => s + measure(k), 0) : 1
    widthOf.set(id, w)
    return w
  }
  const unit = NODE_W + GAP_X
  const place = (id: string, left: number, depth: number) => {
    const w = measure(id)
    out.set(id, { x: left + (w * unit) / 2 - NODE_W / 2, y: depth * (NODE_H + GAP_Y) })
    let cx = left
    for (const k of g.children.get(id) ?? []) {
      if (out.has(k)) continue
      place(k, cx, depth + 1)
      cx += measure(k) * unit
    }
  }
  let left = 0
  for (const r of g.children.get(null) ?? []) {
    place(r, left, 0)
    left += measure(r) * unit
  }
  for (const id of g.nodes.keys()) {
    const m = meta[id]
    if (m && typeof m.x === "number" && typeof m.y === "number") out.set(id, { x: m.x, y: m.y })
  }
  return resolveOverlaps(out)
}

/** 같은 열 근처에서 카드가 겹치면 아래로 밀어낸다 (관리자 layout_meta 좌표가 촘촘해도 읽을 수 있게) */
export function resolveOverlaps(pos: Map<string, Pos>): Map<string, Pos> {
  const ids = [...pos.keys()].sort((a, b) => pos.get(a)!.y - pos.get(b)!.y || pos.get(a)!.x - pos.get(b)!.x || a.localeCompare(b))
  const placed: Pos[] = []
  const out = new Map<string, Pos>()
  for (const id of ids) {
    const p = { ...pos.get(id)! }
    let moved = true
    let guard = 0
    while (moved && guard++ < 200) {
      moved = false
      for (const q of placed) {
        if (Math.abs(p.x - q.x) < NODE_W + GAP_X && Math.abs(p.y - q.y) < NODE_H + GAP_Y) {
          p.y = q.y + NODE_H + GAP_Y
          moved = true
        }
      }
    }
    placed.push(p)
    out.set(id, p)
  }
  return out
}

// ── 자유 사건 수첩 ───────────────────────────────────────────

export type CustomNodeType = "scene" | "choice" | "puzzle" | "ending"
export type CustomNode = { id: string; type: CustomNodeType; title: string; icon?: string; x: number; y: number; selected?: boolean }
export type CustomEdge = { id: string; source: string; target: string; active?: boolean; label?: string }
export type CustomClue = { id: string; title: string; tag?: string; linked_node_id?: string | null; note?: string; collected?: boolean }

export const CUSTOM_LIMITS = { nodes: 200, edges: 400, clues: 200 } as const
const TYPES: readonly string[] = ["scene", "choice", "puzzle", "ending"]
const str = (v: unknown, max = 200) => (typeof v === "string" ? v.slice(0, max) : "")
const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : 0)

/** DB JSON → 안전한 보드 데이터 (손상 항목 제거, 개수 상한) */
export function sanitizeCustomBoard(nodes: unknown, edges: unknown, clues: unknown) {
  const ns: CustomNode[] = []
  for (const n of Array.isArray(nodes) ? nodes.slice(0, CUSTOM_LIMITS.nodes) : []) {
    if (!n || typeof n !== "object") continue
    const o = n as Record<string, unknown>
    if (typeof o.id !== "string" || !TYPES.includes(o.type as string)) continue
    ns.push({ id: o.id, type: o.type as CustomNodeType, title: str(o.title), icon: str(o.icon, 30) || undefined, x: num(o.x), y: num(o.y), selected: o.selected === true })
  }
  const ids = new Set(ns.map((n) => n.id))
  const es: CustomEdge[] = []
  for (const e of Array.isArray(edges) ? edges.slice(0, CUSTOM_LIMITS.edges) : []) {
    if (!e || typeof e !== "object") continue
    const o = e as Record<string, unknown>
    if (typeof o.id !== "string" || typeof o.source !== "string" || typeof o.target !== "string") continue
    if (!ids.has(o.source) || !ids.has(o.target) || o.source === o.target) continue
    es.push({ id: o.id, source: o.source, target: o.target, active: o.active === true, label: str(o.label, 60) || undefined })
  }
  const cs: CustomClue[] = []
  for (const c of Array.isArray(clues) ? clues.slice(0, CUSTOM_LIMITS.clues) : []) {
    if (!c || typeof c !== "object") continue
    const o = c as Record<string, unknown>
    if (typeof o.id !== "string") continue
    const link = typeof o.linked_node_id === "string" && ids.has(o.linked_node_id) ? o.linked_node_id : null
    cs.push({ id: o.id, title: str(o.title), tag: str(o.tag, 30) || undefined, linked_node_id: link, note: str(o.note, 1000) || undefined, collected: o.collected === true })
  }
  return { nodes: ns, edges: es, clues: cs }
}

/** 자유 수첩 퍼즐: 연결된 단서가 1개 이상이고 전부 획득되면 해금 */
export function customPuzzleState(nodeId: string, clues: readonly CustomClue[]): { slots: number; filled: number; unlocked: boolean } {
  const linked = clues.filter((c) => c.linked_node_id === nodeId)
  const filled = linked.filter((c) => c.collected).length
  return { slots: linked.length, filled, unlocked: linked.length > 0 && filled === linked.length }
}

/** 노드 삭제 시 연결된 간선·단서 연결을 함께 정리 */
export function removeCustomNode(board: { nodes: CustomNode[]; edges: CustomEdge[]; clues: CustomClue[] }, id: string) {
  return {
    nodes: board.nodes.filter((n) => n.id !== id),
    edges: board.edges.filter((e) => e.source !== id && e.target !== id),
    clues: board.clues.map((c) => (c.linked_node_id === id ? { ...c, linked_node_id: null } : c)),
  }
}
