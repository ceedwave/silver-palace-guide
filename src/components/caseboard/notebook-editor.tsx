"use client"

import "@xyflow/react/dist/style.css"

import {
  Background, Controls, Handle, Position, ReactFlow, type Connection, type Edge, type Node, type NodeProps, type OnNodesChange,
} from "@xyflow/react"
import { PlusIcon, PuzzleIcon, Trash2Icon } from "lucide-react"
import { useTheme } from "next-themes"
import { useCallback, useMemo, useState, useSyncExternalStore } from "react"
import { toast } from "sonner"

import { HypothesisEditor } from "@/components/caseboard/case-notes"
import { FlowEdge } from "@/components/caseboard/flow-edge"
import { NodeCard, type CardSlot, type VisualKind } from "@/components/caseboard/node-card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Switch } from "@/components/ui/switch"
import {
  CUSTOM_LIMITS, NODE_W, customPuzzleState, removeCustomNode, sanitizeCustomBoard, type CustomClue, type CustomEdge, type CustomNode, type CustomNodeType,
} from "@/lib/caseboard/logic"
import type { CustomCaseValue } from "@/lib/sync/collections"
import { useCollection } from "@/lib/sync/hooks"
import { cn } from "@/lib/utils"

const TYPE_LABEL: Record<CustomNodeType, string> = { scene: "장면", choice: "선택지 분기", puzzle: "단서 퍼즐", ending: "엔딩·보상" }
const KIND: Record<CustomNodeType, VisualKind> = { scene: "scene", choice: "choice", puzzle: "puzzle", ending: "ending" }
const uid = () => crypto.randomUUID()

type Board = { nodes: CustomNode[]; edges: CustomEdge[]; clues: CustomClue[] }

type NData = { n: CustomNode; slots: CardSlot[]; locked: boolean; active: boolean; armed: boolean; onSlot: (s: CardSlot | null) => void }

function EditorNode({ data, selected }: NodeProps<Node<NData>>) {
  const { n, slots, locked, active, armed, onSlot } = data
  const slotList = armed ? [...slots, { id: "__new", label: "새 단서 결합", filled: false }] : slots
  return (
    <div style={{ width: NODE_W }} className={cn("rounded-2xl", selected && "outline-primary outline-2 outline-offset-2")}>
      <Handle type="target" position={Position.Top} className="!bg-[#8b5cf6] !size-3" />
      <NodeCard
        kind={KIND[n.type]}
        title={n.title || `${TYPE_LABEL[n.type]} (제목 없음)`}
        icon={n.icon}
        status={active ? "active" : "unexplored"}
        slots={n.type === "puzzle" ? slotList : undefined}
        locked={locked}
        armed={armed}
        onSlotClick={(s) => onSlot(s.id === "__new" ? null : s)}
        compact
      />
      <Handle type="source" position={Position.Bottom} className="!bg-[#6366f1] !size-3" />
    </div>
  )
}
const nodeTypes = { editor: EditorNode }
const edgeTypes = { flow: FlowEdge }

const QUERY = "(min-width: 768px)"
function useIsDesktop() {
  return useSyncExternalStore(
    (cb) => {
      const m = window.matchMedia(QUERY)
      m.addEventListener("change", cb)
      return () => m.removeEventListener("change", cb)
    },
    () => window.matchMedia(QUERY).matches,
    () => false,
  )
}

export function NotebookEditor({ id, onClose }: { id: string; onClose: () => void }) {
  const cases = useCollection("customCases")
  const { resolvedTheme } = useTheme()
  const desktop = useIsDesktop()
  const cur = cases.values[id]
  const [sel, setSel] = useState<string | null>(null)
  const [armed, setArmed] = useState<string | null>(null)
  const [drag, setDrag] = useState<Record<string, { x: number; y: number }>>({})

  const board: Board = useMemo(() => (cur ? sanitizeCustomBoard(cur.nodes_json, cur.edges_json, cur.clues_json) : { nodes: [], edges: [], clues: [] }), [cur])

  const save = useCallback(
    (patch: Partial<CustomCaseValue> & Partial<Board>) => {
      if (!cur) return
      const { nodes, edges, clues, ...rest } = patch
      cases.set(id, {
        ...cur,
        ...rest,
        nodes_json: nodes ?? board.nodes,
        edges_json: edges ?? board.edges,
        clues_json: clues ?? board.clues,
      })
    },
    [cases, id, cur, board],
  )

  if (!cur) {
    return (
      <div className="space-y-3 py-10 text-center text-sm">
        <p className="text-muted-foreground">이 수첩을 찾을 수 없어요. 다른 기기에서 삭제되었을 수 있습니다.</p>
        <Button variant="outline" onClick={onClose}>목록으로</Button>
      </div>
    )
  }

  const addNode = (type: CustomNodeType) => {
    if (board.nodes.length >= CUSTOM_LIMITS.nodes) return void toast.error(`노드는 최대 ${CUSTOM_LIMITS.nodes}개까지예요.`)
    const i = board.nodes.length
    const maxY = board.nodes.reduce((m, n) => Math.max(m, n.y), -160)
    const node: CustomNode = { id: uid(), type, title: "", x: (i % 3) * 260, y: i < 3 ? 0 : maxY + 180 }
    save({ nodes: [...board.nodes, node] })
    setSel(node.id)
  }
  const updateNode = (nid: string, p: Partial<CustomNode>) => save({ nodes: board.nodes.map((n) => (n.id === nid ? { ...n, ...p } : n)) })
  const connect = (source: string, target: string) => {
    if (source === target) return
    if (board.edges.some((e) => e.source === source && e.target === target)) return
    if (board.edges.length >= CUSTOM_LIMITS.edges) return void toast.error("연결선이 너무 많아요.")
    save({ edges: [...board.edges, { id: uid(), source, target }] })
  }
  const removeNode = (nid: string) => {
    save(removeCustomNode(board, nid))
    setSel(null)
  }
  const addClue = () => {
    if (board.clues.length >= CUSTOM_LIMITS.clues) return
    const c: CustomClue = { id: uid(), title: "새 단서", collected: false, linked_node_id: null }
    save({ clues: [...board.clues, c] })
  }
  const updateClue = (cid: string, p: Partial<CustomClue>) => save({ clues: board.clues.map((c) => (c.id === cid ? { ...c, ...p } : c)) })

  const slotClick = (nodeId: string, slot: CardSlot | null) => {
    if (armed) {
      const chip = board.clues.find((c) => c.id === armed)
      if (!chip) return
      if (chip.linked_node_id && chip.linked_node_id !== nodeId) return void toast.error("이미 다른 퍼즐에 결합된 단서예요.")
      updateClue(armed, { linked_node_id: nodeId, collected: true })
      setArmed(null)
      toast.success("단서가 결합됐어요!")
    } else if (slot) {
      updateClue(slot.id, { collected: !board.clues.find((c) => c.id === slot.id)?.collected })
    } else toast("단서 칩을 먼저 선택하세요")
  }

  const nodeViews = board.nodes.map((n) => {
    const linked = board.clues.filter((c) => c.linked_node_id === n.id)
    const st = customPuzzleState(n.id, board.clues)
    return { n, slots: linked.map((c) => ({ id: c.id, label: c.title, filled: !!c.collected })), locked: n.type === "puzzle" && !st.unlocked }
  })
  const selectedIds = new Set(board.nodes.filter((n) => n.selected).map((n) => n.id))

  const rfNodes: Node<NData>[] = nodeViews.map((v) => ({
    id: v.n.id,
    type: "editor",
    position: drag[v.n.id] ?? { x: v.n.x, y: v.n.y },
    data: { n: v.n, slots: v.slots, locked: v.locked, active: !!v.n.selected, armed: !!armed, onSlot: (s) => slotClick(v.n.id, s) },
    selected: sel === v.n.id,
  }))
  const rfEdges: Edge[] = board.edges.map((e) => ({
    id: e.id,
    source: e.source,
    target: e.target,
    type: "flow",
    data: { status: e.active || (selectedIds.has(e.source) && selectedIds.has(e.target)) ? "active" : "unexplored" },
  }))

  const onNodesChange: OnNodesChange<Node<NData>> = (changes) => {
    for (const ch of changes.toArray()) {
      if (ch.type === "position" && ch.position) {
        const pos = ch.position
        setDrag((d) => ({ ...d, [ch.id]: pos }))
        if (ch.dragging === false) {
          updateNode(ch.id, { x: Math.round(pos.x), y: Math.round(pos.y) })
          setDrag((d) => {
            const { [ch.id]: _drop, ...rest } = d
            void _drop
            return rest
          })
        }
      }
      if (ch.type === "remove") removeNode(ch.id)
    }
  }

  const selNode = board.nodes.find((n) => n.id === sel) ?? null
  const ordered = [...board.nodes].sort((a, b) => a.y - b.y || a.x - b.x)

  return (
    <div className="space-y-4">
      <div className="bg-card flex flex-wrap items-center gap-2 rounded-2xl border p-3">
        <Button variant="ghost" size="sm" onClick={onClose}>← 목록</Button>
        <Input aria-label="사건 수첩 제목" value={cur.title} maxLength={80} onChange={(e) => save({ title: e.target.value })} className="h-8 min-w-40 flex-1 font-semibold" />
        <Input aria-label="챕터 태그" placeholder="예: Main 2-1" value={cur.chapter_tag ?? ""} maxLength={30} onChange={(e) => save({ chapter_tag: e.target.value || null })} className="h-8 w-32" />
      </div>

      <div className="flex flex-wrap gap-2" role="group" aria-label="노드 추가">
        {(Object.keys(TYPE_LABEL) as CustomNodeType[]).map((t) => (
          <Button key={t} variant="outline" size="sm" onClick={() => addNode(t)}>
            <PlusIcon className="size-3.5" /> {TYPE_LABEL[t]}
          </Button>
        ))}
        <span className="text-muted-foreground self-center text-xs tabular-nums">{board.nodes.length}/{CUSTOM_LIMITS.nodes}</span>
      </div>

      {desktop ? (
        <div className="bg-card h-[min(68vh,620px)] w-full overflow-hidden rounded-2xl border">
          <ReactFlow
            nodes={rfNodes}
            edges={rfEdges}
            nodeTypes={nodeTypes}
            edgeTypes={edgeTypes}
            forceColorMode={resolvedTheme === "dark" ? "dark" : "light"}
            onNodesChange={onNodesChange}
            onConnect={(c: Connection) => c.source && c.target && connect(c.source, c.target)}
            onNodeClick={(_, n) => setSel(n.id)}
            onPaneClick={() => setSel(null)}
            onEdgesDelete={(es) => save({ edges: board.edges.filter((e) => !es.some((x) => x.id === e.id)) })}
            fitView
            minZoom={0.3}
            maxZoom={1.6}
            deleteKeyCode={["Backspace", "Delete"]}
          >
            <Background gap={24} size={1.2} />
            <Controls showInteractive={false} />
          </ReactFlow>
        </div>
      ) : (
        <ol className="space-y-2" aria-label="노드 목록">
          {ordered.length === 0 ? <li className="text-muted-foreground bg-card rounded-xl border border-dashed py-10 text-center text-sm">위 버튼으로 노드를 추가해 보세요.</li> : null}
          {ordered.map((n) => {
            const v = nodeViews.find((x) => x.n.id === n.id)!
            return (
              <li key={n.id} className="relative flex gap-3">
                <div className="relative flex w-4 shrink-0 justify-center" aria-hidden>
                  <span className={cn("absolute top-0 h-full w-1 rounded-full", n.selected ? "sp-flow-line-active" : "bg-muted-foreground/20")} />
                </div>
                <div className="min-w-0 flex-1" onClick={() => setSel(n.id)}>
                  <NodeCard
                    kind={KIND[n.type]}
                    title={n.title || `${TYPE_LABEL[n.type]} (제목 없음)`}
                    status={n.selected ? "active" : "unexplored"}
                    slots={n.type === "puzzle" ? (armed ? [...v.slots, { id: "__new", label: "새 단서 결합", filled: false }] : v.slots) : undefined}
                    locked={v.locked}
                    armed={!!armed}
                    onSlotClick={(s) => slotClick(n.id, s.id === "__new" ? null : s)}
                    compact
                    className={cn(sel === n.id && "outline-primary outline-2 outline-offset-2")}
                  />
                </div>
              </li>
            )
          })}
        </ol>
      )}

      {selNode ? (
        <section className="bg-card space-y-3 rounded-2xl border p-3" aria-label="선택한 노드 편집">
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm font-semibold">{TYPE_LABEL[selNode.type]} 편집</p>
            <Button variant="ghost" size="sm" onClick={() => removeNode(selNode.id)} className="text-destructive">
              <Trash2Icon className="size-3.5" /> 삭제
            </Button>
          </div>
          <Input aria-label="노드 제목" value={selNode.title} maxLength={120} placeholder="제목" onChange={(e) => updateNode(selNode.id, { title: e.target.value })} />
          <label className="flex items-center justify-between gap-2 text-sm">
            내가 선택한 경로에 포함
            <Switch checked={!!selNode.selected} onCheckedChange={(v) => updateNode(selNode.id, { selected: v })} />
          </label>
          <div className="space-y-1.5">
            <p className="text-muted-foreground text-xs">다음 노드로 연결 (눌러서 연결/해제)</p>
            <div className="flex flex-wrap gap-1.5">
              {board.nodes.filter((n) => n.id !== selNode.id).map((n) => {
                const edge = board.edges.find((e) => e.source === selNode.id && e.target === n.id)
                return (
                  <button
                    key={n.id}
                    type="button"
                    aria-pressed={!!edge}
                    onClick={() => (edge ? save({ edges: board.edges.filter((e) => e.id !== edge.id) }) : connect(selNode.id, n.id))}
                    className={cn("max-w-44 truncate rounded-full border px-2.5 py-1 text-xs", edge ? "border-primary bg-primary text-primary-foreground" : "bg-background text-muted-foreground")}
                  >
                    {n.title || TYPE_LABEL[n.type]}
                  </button>
                )
              })}
              {board.nodes.length < 2 ? <span className="text-muted-foreground text-xs">노드를 더 추가하세요.</span> : null}
            </div>
          </div>
        </section>
      ) : null}

      <section className="bg-card space-y-2 rounded-2xl border p-3" aria-label="단서 트레이">
        <div className="flex items-center justify-between">
          <h2 className="flex items-center gap-1.5 text-sm font-semibold"><PuzzleIcon className="text-primary size-4" /> 내 단서 칩</h2>
          <Button variant="outline" size="sm" onClick={addClue}><PlusIcon className="size-3.5" /> 단서 추가</Button>
        </div>
        {armed ? <p className="text-primary text-xs font-medium">퍼즐 노드의 슬롯을 눌러 결합하세요 (다시 누르면 취소)</p> : null}
        {board.clues.length === 0 ? <p className="text-muted-foreground text-xs">단서를 추가하고 퍼즐 노드 슬롯에 결합해 보세요.</p> : null}
        <ul className="space-y-1.5">
          {board.clues.map((c) => (
            <li key={c.id} className={cn("bg-background flex flex-wrap items-center gap-2 rounded-xl border-2 p-2", c.collected ? "border-[#8b5cf6]/60" : "border-dashed", armed === c.id && "border-[#6366f1] ring-2 ring-[#6366f1]/40")}>
              <input type="checkbox" aria-label={`${c.title} 획득`} checked={!!c.collected} onChange={(e) => updateClue(c.id, { collected: e.target.checked })} className="accent-[var(--primary)]" />
              <Input aria-label="단서 이름" value={c.title} maxLength={80} onChange={(e) => updateClue(c.id, { title: e.target.value })} className="h-7 min-w-32 flex-1 text-xs" />
              <select
                aria-label={`${c.title} 연결 퍼즐`}
                value={c.linked_node_id ?? ""}
                onChange={(e) => updateClue(c.id, { linked_node_id: e.target.value || null })}
                className="bg-background h-7 max-w-36 rounded-md border px-1 text-xs"
              >
                <option value="">연결 안 함</option>
                {board.nodes.filter((n) => n.type === "puzzle").map((n) => <option key={n.id} value={n.id}>{n.title || "퍼즐"}</option>)}
              </select>
              <Button variant={armed === c.id ? "default" : "outline"} size="sm" onClick={() => setArmed(armed === c.id ? null : c.id)} className="h-7 text-xs">결합</Button>
              <Button variant="ghost" size="icon" aria-label={`${c.title} 삭제`} className="size-7" onClick={() => save({ clues: board.clues.filter((x) => x.id !== c.id) })}>
                <Trash2Icon className="size-3.5" />
              </Button>
            </li>
          ))}
        </ul>
      </section>

      <HypothesisEditor label="가설 메모" value={cur.hypothesis_md} onChange={(v) => save({ hypothesis_md: v })} />
    </div>
  )
}
