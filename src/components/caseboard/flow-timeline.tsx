"use client"

import { toast } from "sonner"

import { NodeCard, type CardSlot, type VisualKind } from "@/components/caseboard/node-card"
import type { BoardCase, BoardNode } from "@/components/caseboard/types"
import type { CaseBoardApi } from "@/components/caseboard/use-case-board"
import { cn } from "@/lib/utils"

const KIND: Record<BoardNode["type"], VisualKind> = { scene: "scene", choice: "choice", deduction: "puzzle", ending: "ending" }

/** 깊이 우선 순서 + 깊이 */
function flatten(kase: BoardCase, api: CaseBoardApi): { node: BoardNode; depth: number }[] {
  const byId = new Map(kase.nodes.map((n) => [n.id, n]))
  const out: { node: BoardNode; depth: number }[] = []
  const seen = new Set<string>()
  const walk = (id: string, depth: number) => {
    if (seen.has(id)) return
    seen.add(id)
    out.push({ node: byId.get(id)!, depth })
    for (const k of api.graph.children.get(id) ?? []) walk(k, depth + 1)
  }
  for (const r of api.graph.children.get(null) ?? []) walk(r, 0)
  return out
}

/** 모바일: 흐르는 세로 연결선 기반 비주얼 카드 플로우 */
export function FlowTimeline({ kase, api }: { kase: BoardCase; api: CaseBoardApi }) {
  const items = flatten(kase, api)
  const clueById = new Map(kase.clues.map((c) => [c.id, c]))

  return (
    <ol className="space-y-0" aria-label="사건 분기 플로우">
      {items.map(({ node, depth }, i) => {
        const v = api.views.get(node.id)!
        const slots: CardSlot[] = node.requiredClueIds.map((id) => ({ id, label: clueById.get(id)?.title ?? "단서", filled: api.collected.has(id) }))
        const isLast = i === items.length - 1
        return (
          <li key={node.id} className="relative flex gap-3" style={{ paddingLeft: Math.min(depth, 3) * 14 }}>
            <div className="relative flex w-5 shrink-0 justify-center" aria-hidden>
              <span
                className={cn(
                  "absolute top-0 w-1 rounded-full",
                  isLast ? "h-6" : "h-full",
                  v.status === "active" ? "sp-flow-line-active" : v.status === "visited" ? "bg-[#6366f1]/40" : "border-muted-foreground/30 border-l-2 border-dashed bg-transparent",
                )}
              />
              <span
                className={cn(
                  "z-10 mt-5 size-3 rounded-full border-2",
                  v.status === "active" ? "border-[#8b5cf6] bg-[#8b5cf6]" : v.status === "visited" ? "border-[#6366f1] bg-card" : "border-muted-foreground/50 bg-card",
                )}
              />
            </div>
            <div className="min-w-0 flex-1 pb-3">
              <NodeCard
                kind={KIND[node.type]}
                title={node.type === "choice" && node.choiceLabel ? node.choiceLabel : node.title}
                subtitle={node.type === "choice" && node.choiceLabel ? node.title : null}
                icon={node.icon}
                status={v.status}
                shielded={!v.access.revealed}
                locked={v.access.puzzleLocked}
                unreachable={!v.access.reachable}
                slots={slots}
                missable={node.missable}
                reward={v.access.outcomeRevealed ? node.reward : null}
                outcome={v.access.outcomeRevealed ? node.outcome : null}
                selectable={v.access.selectable}
                onSelect={() => api.pick(node.id)}
                armed={!!api.armedClue}
                onSlotClick={(s) => {
                  if (s.filled) return
                  const r = api.attach(node.id, api.armedClue)
                  if (r === "none") toast("단서 트레이에서 칩을 먼저 고르세요")
                  else if (r === "wrong") toast.error("이 슬롯에 맞지 않는 단서예요.")
                  else toast.success("단서가 결합됐어요!")
                }}
              />
            </div>
          </li>
        )
      })}
    </ol>
  )
}
