"use client"

import { useCallback, useMemo, useSyncExternalStore } from "react"

import type { CollectionName, CollectionValues } from "@/lib/sync/collections"
import type { EntryMap } from "@/lib/sync/merge"
import { getMergeRequest, getStatus, subscribeStatus, type SyncStatus } from "@/lib/sync/status"
import { getServerSnapshot, getSnapshot, removeItem, setItem, subscribe } from "@/lib/sync/store"

/** 컬렉션 전체(삭제 표식 포함) 구독 */
export function useCollectionMap<N extends CollectionName>(name: N): EntryMap<CollectionValues[N]> {
  return useSyncExternalStore(
    useCallback((cb) => subscribe(name, cb), [name]),
    () => getSnapshot(name),
    getServerSnapshot as () => EntryMap<CollectionValues[N]>,
  )
}

/** 삭제된 항목을 제외한 { key: value } */
export function useCollection<N extends CollectionName>(name: N) {
  const map = useCollectionMap(name)
  const values = useMemo(() => {
    const out: Record<string, CollectionValues[N]> = {}
    for (const [k, e] of Object.entries(map)) if (!e.d) out[k] = e.v
    return out
  }, [map])
  const set = useCallback((key: string, v: CollectionValues[N]) => setItem(name, key, v), [name])
  const remove = useCallback((key: string) => removeItem(name, key), [name])
  return { map, values, set, remove }
}

const serverStatus: SyncStatus = { state: "local", userId: null, pending: 0, lastSyncedAt: null }
export function useSyncStatus(): SyncStatus {
  return useSyncExternalStore(subscribeStatus, getStatus, () => serverStatus)
}
export function useMergeRequest() {
  return useSyncExternalStore(subscribeStatus, getMergeRequest, () => null)
}

/** 하이드레이션 이후 true (서버/첫 렌더에서는 false) */
export function useHydrated() {
  return useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  )
}
