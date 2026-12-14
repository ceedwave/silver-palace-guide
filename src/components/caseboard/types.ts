import type { NodeKind } from "@/lib/caseboard/logic"

/** 서버 → 클라이언트로 넘기는 경량 사건 데이터 */
export type BoardNode = {
  id: string
  parentId: string | null
  type: NodeKind
  title: string
  choiceLabel: string | null
  requiredClueIds: string[]
  outcome: string | null
  reward: string | null
  missable: boolean
  isSpoiler: boolean
  sortOrder: number
  icon: string | null
  x: number | null
  y: number | null
}
export type BoardClue = {
  id: string
  title: string
  clueType: "evidence" | "testimony" | "document" | "suspect"
  locationHint: string | null
  description: string
  isSpoiler: boolean
}
export type BoardCase = {
  id: string
  slug: string
  title: string
  chapterCode: string
  summary: string | null
  defaultSpoiler: boolean
  nodes: BoardNode[]
  clues: BoardClue[]
}
