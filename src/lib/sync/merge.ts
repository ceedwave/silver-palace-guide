/**
 * 동기화 병합 순수 로직 (localStorage ↔ Cloud). 외부 의존성 없음 → node:test로 검증.
 *
 * 항목(Entry)은 키 단위로 병합한다. t = 마지막 수정 시각(ms), d = 삭제 표식(tombstone),
 * s = 클라우드에 반영 확인됨(다른 기기의 삭제 판별에 사용).
 */

export type Entry<T = unknown> = { v: T; t: number; d?: boolean; s?: boolean }
export type EntryMap<T = unknown> = Record<string, Entry<T>>
export type CloudMap<T = unknown> = Record<string, { v: T; t: number }>

export type MergePolicy = "merge" | "cloud" | "local"

export type MergeResult<T> = {
  next: EntryMap<T>
  /** 클라우드로 올릴 키 */
  toUpsert: string[]
  /** 클라우드에서 지울 키 */
  toDelete: string[]
}

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)
const live = <T>(m: EntryMap<T>) => Object.keys(m).filter((k) => !m[k].d)

/** 최초 로그인(연결) 시 병합 */
export function mergeItems<T>(local: EntryMap<T>, cloud: CloudMap<T>, policy: MergePolicy): MergeResult<T> {
  const next: EntryMap<T> = {}
  const toUpsert: string[] = []
  const toDelete: string[] = []

  if (policy === "cloud") {
    for (const [k, c] of Object.entries(cloud)) next[k] = { v: c.v, t: c.t, s: true }
    return { next, toUpsert, toDelete }
  }

  if (policy === "local") {
    for (const k of live(local)) {
      next[k] = { v: local[k].v, t: local[k].t, s: false }
      toUpsert.push(k)
    }
    for (const k of Object.keys(cloud)) if (!next[k]) toDelete.push(k)
    return { next, toUpsert, toDelete }
  }

  const keys = new Set([...Object.keys(local), ...Object.keys(cloud)])
  for (const k of keys) {
    const l = local[k]
    const c = cloud[k]
    if (l && c) {
      if (l.d) {
        if (l.t > c.t) toDelete.push(k)
        else next[k] = { v: c.v, t: c.t, s: true }
      } else if (same(l.v, c.v)) next[k] = { v: c.v, t: Math.max(l.t, c.t), s: true }
      else if (l.t > c.t) {
        next[k] = { v: l.v, t: l.t, s: false }
        toUpsert.push(k)
      } else next[k] = { v: c.v, t: c.t, s: true }
    } else if (l) {
      if (l.d) continue
      next[k] = { v: l.v, t: l.t, s: false }
      toUpsert.push(k)
    } else if (c) {
      next[k] = { v: c.v, t: c.t, s: true }
    }
  }
  return { next, toUpsert, toDelete }
}

/**
 * 재동기화(탭 복귀 등): 클라우드 "전체" 조회 결과와 대조.
 * - 대기 중(pending) 키는 로컬 우선.
 * - deletable 컬렉션은 이미 동기화(s)된 항목이 클라우드에서 사라졌으면 다른 기기에서 삭제된 것 → 로컬에서도 제거.
 */
export function pullMerge<T>(
  local: EntryMap<T>,
  cloud: CloudMap<T>,
  pending: ReadonlySet<string>,
  deletable: boolean,
): MergeResult<T> {
  const next: EntryMap<T> = {}
  const toUpsert: string[] = []
  const toDelete: string[] = []
  const keys = new Set([...Object.keys(local), ...Object.keys(cloud)])

  for (const k of keys) {
    const l = local[k]
    const c = cloud[k]
    if (l && l.d) {
      // 삭제 대기: 클라우드에 있으면 삭제 요청 유지, 없으면 표식 정리
      if (c) {
        next[k] = l
        toDelete.push(k)
      }
      continue
    }
    if (l && c) {
      if (pending.has(k)) {
        next[k] = l
        toUpsert.push(k)
      } else if (same(l.v, c.v)) next[k] = { v: c.v, t: Math.max(l.t, c.t), s: true }
      else if (c.t >= l.t) next[k] = { v: c.v, t: c.t, s: true }
      else {
        next[k] = { v: l.v, t: l.t, s: false }
        toUpsert.push(k)
      }
    } else if (c) {
      next[k] = { v: c.v, t: c.t, s: true }
    } else if (l) {
      if (!pending.has(k) && l.s && deletable) continue // 다른 기기에서 삭제됨
      next[k] = l
      toUpsert.push(k)
    }
  }
  return { next, toUpsert, toDelete }
}

export function countLive(m: EntryMap): number {
  return live(m).length
}
