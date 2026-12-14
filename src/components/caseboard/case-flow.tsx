"use client"

import "@xyflow/react/dist/style.css"

import { Background, Controls, Handle, Position, ReactFlow, type Edge, type Node, type NodeProps } from "@xyflow/react"
import { useTheme } from "next-themes"
import { useMemo } from "react"
import { toast } from "sonner"

import { FlowEdge } from "@/components/caseboard/flow-edge"
import { NodeCard, type CardSlot, type VisualKind } from "@/components/caseboard/node-card"
import type { BoardCase, BoardNode } from "@/components/caseboard/types"
import type { CaseBoardApi } from "@/components/caseboard/use-case-board"
import { NODE_H, NODE_W, edgeStatus } from "@/lib/caseboard/logic"

type Data = { node: BoardNode; kase: BoardCase; api: CaseBoardApi }

const KIND: Record<BoardNode["type"], VisualKind> = { scene: "scene", choice: "choice", deduction: "puzzle", ending: "ending" }

function BoardNodeView({ data }: NodeProps<Node<Data>>) {
  const { node, kase, api } = data
  const v = api.views.get(node.id)!
  const clueById = new Map(kase.clues.map((c) => [c.id, c]))
  const slots: CardSlot[] = node.requiredClueIds.map((id) => ({ id, label: clueById.get(id)?.title ?? "단서", filled: api.collected.has(id) }))
  const shielded = !v.access.revealed
  return (
    <div style={{ width: NODE_W }}>
      <Handle type="target" position={Position.Top} className="!opacity-0" isConnectable={false} />
      <NodeCard
        kind={KIND[node.type]}
        title={node.type === "choice" && node.choiceLabel ? node.choiceLabel : node.title}
        subtitle={node.type === "choice" && node.choiceLabel ? node.title : null}
        icon={node.icon}
        status={v.status}
        shielded={shielded}
        locked={v.access.puzzleLocked}
        unreachable={!v.access.reachable}
        slots={slots}
        missable={node.missable}
        reward={v.access.outcomeRevealed ? node.reward : null}
        outcome={v.access.outcomeRevealed ? node.outcome : null}
        selectable={v.access.selectable}
        compact
        onSelect={() => api.pick(node.id)}
        armed={!!api.armedClue}
        onSlotClick={(s) => {
          if (s.filled) return
          const r = api.attach(node.id, api.armedClue)
          if (r === "none") toast("단서 칩을 먼저 고르세요", { description: "아래 단서 트레이에서 칩을 선택한 뒤 빈 슬롯을 누르면 결합돼요." })
          else if (r === "wrong") toast.error("이 슬롯에 맞지 않는 단서예요.")
          else toast.success("단서가 결합됐어요!")
        }}
      />
      <Handle type="source" position={Position.Bottom} className="!opacity-0" isConnectable={false} />
    </div>
  )
}

const nodeTypes = { board: BoardNodeView }
const edgeTypes = { flow: FlowEdge }

/** PC: 줌/패닝 가능한 인터랙티브 분기 그래프 */
export function CaseFlow({ kase, api }: { kase: BoardCase; api: CaseBoardApi }) {
  const { resolvedTheme } = useTheme()

  const nodes: Node<Data>[] = useMemo(
    () =>
      kase.nodes.map((n) => ({
        id: n.id,
        type: "board",
        position: api.positions.get(n.id) ?? { x: 0, y: 0 },
        data: { node: n, kase, api },
        draggable: false,
        connectable: false,
        width: NODE_W,
        height: NODE_H,
      })),
    [kase, api],
  )
  const edges: Edge[] = useMemo(
    () =>
      kase.nodes
        .filter((n) => n.parentId && api.graph.nodes.has(n.parentId))
        .map((n) => ({
          id: `e-${n.parentId}-${n.id}`,
          source: n.parentId!,
          target: n.id,
          type: "flow",
          data: { status: edgeStatus(n.id, api.path, api.states) },
          selectable: false,
        })),
    [kase.nodes, api.graph, api.path, api.states],
  )

  return (
    <div className="bg-card h-[min(70vh,640px)] w-full overflow-hidden rounded-2xl border" role="application" aria-label="사건 분기 그래프">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        edgeTypes={edgeTypes}
        forceColorMode={resolvedTheme === "dark" ? "dark" : "light"}
        fitView
        fitViewOptions={{ padding: 0.2 }}
        minZoom={0.3}
        maxZoom={1.6}
        nodesDraggable={false}
        nodesConnectable={false}
        elementsSelectable={false}
        proOptions={{ hideAttribution: false }}
      >
        <Background gap={24} size={1.2} />
        <Controls showInteractive={false} />
      </ReactFlow>
    </div>
  )
}
