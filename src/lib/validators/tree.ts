/** 스토리 분기 트리 헬퍼 (parent_node_id 기반 트리/DAG) */

export type TreeLink = { id: string; parent_node_id: string | null }

/** nodeId의 부모를 newParentId로 바꾸면 사이클이 생기는가? (newParentId가 nodeId 자신이거나 자손이면 true) */
export function wouldCreateCycle(nodes: readonly TreeLink[], nodeId: string, newParentId: string | null): boolean {
  if (!newParentId) return false
  if (newParentId === nodeId) return true
  const parentOf = new Map(nodes.map((n) => [n.id, n.parent_node_id]))
  parentOf.set(nodeId, newParentId)
  const seen = new Set<string>()
  let cursor: string | null | undefined = newParentId
  while (cursor) {
    if (cursor === nodeId) return true
    if (seen.has(cursor)) return true
    seen.add(cursor)
    cursor = parentOf.get(cursor)
  }
  return false
}

/** 전체 링크 집합에 사이클이 있는지 검사 (임포트 검증용). 사이클에 포함된 노드 ID를 반환 */
export function findCycleNodes(nodes: readonly TreeLink[]): string[] {
  const parentOf = new Map(nodes.map((n) => [n.id, n.parent_node_id]))
  const bad = new Set<string>()
  for (const node of nodes) {
    const seen = new Set<string>()
    let cursor: string | null | undefined = node.id
    while (cursor) {
      if (seen.has(cursor)) {
        bad.add(node.id)
        break
      }
      seen.add(cursor)
      cursor = parentOf.get(cursor)
    }
  }
  return [...bad]
}

export type TreeNode<T extends TreeLink> = T & { children: TreeNode<T>[] }

/** 평면 목록 → 루트 배열 (부모가 목록에 없으면 루트로 취급) */
export function buildTree<T extends TreeLink & { sort_order?: number }>(rows: readonly T[]): TreeNode<T>[] {
  const map = new Map<string, TreeNode<T>>()
  for (const row of rows) map.set(row.id, { ...row, children: [] })
  const roots: TreeNode<T>[] = []
  for (const node of map.values()) {
    const parent = node.parent_node_id ? map.get(node.parent_node_id) : undefined
    if (parent && parent !== node) parent.children.push(node)
    else roots.push(node)
  }
  const sort = (list: TreeNode<T>[]) => {
    list.sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0))
    list.forEach((n) => sort(n.children))
  }
  sort(roots)
  return roots
}
