"use client"

import { useCallback, useMemo, useState } from "react"
import { toast } from "sonner"

import type { BoardCase } from "@/components/caseboard/types"
import {
  activePath, buildGraph, endingProgress, layoutGraph, nodeAccess, nodeStatus, selectNode, type Access, type NodeStatus, type StateMap,
} from "@/lib/caseboard/logic"
import { useCollection } from "@/lib/sync/hooks"
import { removeItem, setItems } from "@/lib/sync/store"

export type NodeView = {
  id: string
  access: Access
  status: NodeStatus
}

/** 공식 사건 보드의 개인 진행 상태(분기·단서·메모)와 동작. 모든 변경은 동기화 컬렉션에 낙관적으로 기록된다. */
export function useCaseBoard(c: BoardCase) {
  const nodeStates = useCollection("nodeStates")
  const clueStates = useCollection("clueStates")
  const notes = useCollection("caseNotes")
  const [armedClue, setArmedClue] = useState<string | null>(null)

  const graph = useMemo(
    () => buildGraph(c.nodes.map((n) => ({ id: n.id, parentId: n.parentId, type: n.type, sortOrder: n.sortOrder, requiredClueIds: n.requiredClueIds, isSpoiler: n.isSpoiler }))),
    [c.nodes],
  )
  const positions = useMemo(() => {
    const meta: Record<string, { x?: number; y?: number }> = {}
    for (const n of c.nodes) if (n.x !== null && n.y !== null) meta[n.id] = { x: n.x, y: n.y }
    return layoutGraph(graph, meta)
  }, [graph, c.nodes])

  const states: StateMap = useMemo(() => {
    const out: StateMap = {}
    for (const [id, e] of Object.entries(nodeStates.map)) {
      if (e.d || !graph.nodes.has(id) || e.v.case_id !== c.id) continue
      out[id] = { state: e.v.state, t: e.t }
    }
    return out
  }, [nodeStates.map, graph, c.id])

  const collected = useMemo(() => {
    const s = new Set<string>()
    for (const [id, v] of Object.entries(clueStates.values)) if (v.case_id === c.id && v.collected) s.add(id)
    return s
  }, [clueStates.values, c.id])

  const note = useMemo(() => notes.values[c.id] ?? { hypothesis_md: "", spoiler_unlocked: false }, [notes.values, c.id])
  const spoilerUnlocked = note.spoiler_unlocked

  const path = useMemo(() => activePath(graph, states), [graph, states])
  const views = useMemo(() => {
    const m = new Map<string, NodeView>()
    for (const n of c.nodes) {
      m.set(n.id, {
        id: n.id,
        access: nodeAccess(graph, n.id, states, collected, { spoilerUnlocked, caseDefaultSpoiler: c.defaultSpoiler }),
        status: nodeStatus(n.id, path, states),
      })
    }
    return m
  }, [c.nodes, c.defaultSpoiler, graph, states, collected, spoilerUnlocked, path])

  const pick = useCallback(
    (nodeId: string) => {
      const v = views.get(nodeId)
      if (!v) return
      if (v.access.puzzleLocked) return void toast("단서가 부족해요", { description: "필요한 단서 칩을 모두 결합하면 열립니다." })
      if (!v.access.reachable) return void toast("아직 갈 수 없어요", { description: "이전 단계를 먼저 선택해 주세요." })
      const changes = selectNode(graph, states, nodeId)
      setItems("nodeStates", changes.map((ch) => ({ key: ch.nodeId, v: { case_id: c.id, state: ch.state } })))
    },
    [views, graph, states, c.id],
  )

  const setClue = useCallback(
    (clueId: string, patch: Partial<{ collected: boolean; suspect_tag: string | null; personal_note: string | null }>) => {
      const cur = clueStates.values[clueId] ?? { case_id: c.id, collected: false, suspect_tag: null, personal_note: null }
      clueStates.set(clueId, { ...cur, case_id: c.id, ...patch })
    },
    [clueStates, c.id],
  )

  /** 단서 칩을 퍼즐 노드의 빈 슬롯에 결합 */
  const attach = useCallback(
    (nodeId: string, clueId: string | null): "ok" | "wrong" | "none" => {
      const node = c.nodes.find((n) => n.id === nodeId)
      if (!node || !clueId) return "none"
      if (!node.requiredClueIds.includes(clueId)) return "wrong"
      setClue(clueId, { collected: true })
      setArmedClue(null)
      return "ok"
    },
    [c.nodes, setClue],
  )

  const setNote = useCallback(
    (patch: Partial<{ hypothesis_md: string; spoiler_unlocked: boolean }>) => notes.set(c.id, { ...note, ...patch }),
    [notes, c.id, note],
  )

  /** 탐색 기록 초기화(이 사건의 분기 상태 삭제) */
  const resetProgress = useCallback(() => {
    for (const id of Object.keys(states)) removeItem("nodeStates", id)
    toast.success("이 사건의 분기 탐색 기록을 초기화했어요.")
  }, [states])

  return {
    graph, positions, states, collected, path, views, note, spoilerUnlocked, armedClue, setArmedClue,
    pick, setClue, attach, setNote, resetProgress, clueValues: clueStates.values,
    progress: endingProgress(graph, states),
  }
}
export type CaseBoardApi = ReturnType<typeof useCaseBoard>
