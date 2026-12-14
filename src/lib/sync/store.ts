"use client"

import { COLLECTIONS, COLLECTION_NAMES, type CollectionName, type CollectionValues } from "@/lib/sync/collections"
import type { Entry, EntryMap } from "@/lib/sync/merge"

/**
 * localStorage 기반 로컬 퍼스트 저장소. 비로그인에서도 모든 개인화 기능이 이 저장소로 즉시 동작한다.
 * 키: `sp:sync:v1:<collection>` = { [itemKey]: { v, t, d?, s? } }, 메타: `sp:sync:v1:meta`.
 */
export const PREFIX = "sp:sync:v1:"
const META_KEY = `${PREFIX}meta`

export type SyncMeta = { linkedUserId: string | null }

const EMPTY: EntryMap = Object.freeze({}) as EntryMap
const cache = new Map<CollectionName, EntryMap>()
const listeners = new Map<CollectionName, Set<() => void>>()
const changeHooks = new Set<(name: CollectionName, keys: string[]) => void>()

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch {
    return fallback
  }
}
function write(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    /* 저장 불가 환경에서는 메모리 캐시로만 동작 */
  }
}

function load(name: CollectionName): EntryMap {
  let m = cache.get(name)
  if (!m) {
    const raw = read<unknown>(`${PREFIX}${name}`, {})
    m = raw && typeof raw === "object" && !Array.isArray(raw) ? (raw as EntryMap) : {}
    cache.set(name, m)
  }
  return m
}

function notify(name: CollectionName) {
  listeners.get(name)?.forEach((l) => l())
}

export function getSnapshot<N extends CollectionName>(name: N): EntryMap<CollectionValues[N]> {
  if (typeof window === "undefined") return EMPTY as EntryMap<CollectionValues[N]>
  return load(name) as EntryMap<CollectionValues[N]>
}
export const getServerSnapshot = () => EMPTY

export function subscribe(name: CollectionName, cb: () => void) {
  let set = listeners.get(name)
  if (!set) listeners.set(name, (set = new Set()))
  set.add(cb)
  return () => set.delete(cb)
}

/** 엔진이 변경 알림을 받는 훅 */
export function onLocalChange(fn: (name: CollectionName, keys: string[]) => void) {
  changeHooks.add(fn)
  return () => changeHooks.delete(fn)
}

function commit(name: CollectionName, next: EntryMap, keys: string[], emit: boolean) {
  cache.set(name, next)
  write(`${PREFIX}${name}`, next)
  notify(name)
  if (emit) changeHooks.forEach((h) => h(name, keys))
}

/** 낙관적 쓰기: 즉시 로컬에 반영하고 엔진에 업로드 대기를 알린다 */
export function setItem<N extends CollectionName>(name: N, key: string, v: CollectionValues[N]) {
  const cur = load(name)
  commit(name, { ...cur, [key]: { v, t: Date.now(), s: false } as Entry }, [key], true)
}

/** 여러 항목을 한 번에 쓰기 (한 번의 커밋·알림) */
export function setItems<N extends CollectionName>(name: N, items: { key: string; v: CollectionValues[N] }[]) {
  if (!items.length) return
  const cur = { ...load(name) }
  const t = Date.now()
  for (const { key, v } of items) cur[key] = { v, t, s: false } as Entry
  commit(name, cur, items.map((i) => i.key), true)
}

/** 삭제: 동기화된 적 있으면 표식(tombstone)을 남겨 클라우드에서도 지운다 */
export function removeItem(name: CollectionName, key: string) {
  const cur = load(name)
  const e = cur[key]
  if (!e) return
  const next = { ...cur }
  if (e.s && COLLECTIONS[name].deletable) next[key] = { v: e.v, t: Date.now(), d: true, s: false }
  else delete next[key]
  commit(name, next, [key], true)
}

/** 엔진 전용: 알림 없이 전체 교체 (병합 결과 반영) */
export function replaceCollection(name: CollectionName, next: EntryMap) {
  commit(name, next, [], false)
}

/** 엔진 전용: 업로드 성공 표시 (그 사이 다시 수정되지 않은 항목만) */
export function markSynced(name: CollectionName, items: { key: string; t: number }[], removed: string[] = []) {
  const cur = load(name)
  let changed = false
  const next = { ...cur }
  for (const { key, t } of items) {
    const e = next[key]
    if (e && e.t === t && !e.d) {
      next[key] = { ...e, s: true }
      changed = true
    }
  }
  for (const key of removed) {
    const e = next[key]
    if (e && (e.d || !e.s)) {
      delete next[key]
      changed = true
    }
  }
  if (changed) commit(name, next, [], false)
}

export function dropItems(name: CollectionName, keys: string[]) {
  const next = { ...load(name) }
  for (const k of keys) delete next[k]
  commit(name, next, [], false)
}

export function getMeta(): SyncMeta {
  const m = read<Partial<SyncMeta>>(META_KEY, {})
  return { linkedUserId: typeof m.linkedUserId === "string" ? m.linkedUserId : null }
}
export function setMeta(meta: SyncMeta) {
  write(META_KEY, meta)
}

/** 로컬 동기화 데이터 전체 삭제 (회원 탈퇴 / 다른 계정 로그인 시 격리) */
export function clearAllSyncData() {
  try {
    const keys: string[] = []
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i)
      if (k && (k.startsWith(PREFIX) || k === "sp:codes:used")) keys.push(k)
    }
    keys.forEach((k) => localStorage.removeItem(k))
  } catch {
    /* noop */
  }
  cache.clear()
  COLLECTION_NAMES.forEach(notify)
}

/** 다른 탭에서의 변경 반영 */
export function attachStorageListener() {
  const onStorage = (e: StorageEvent) => {
    if (!e.key || !e.key.startsWith(PREFIX)) return
    if (e.key === META_KEY) return
    const name = e.key.slice(PREFIX.length) as CollectionName
    if (!(name in COLLECTIONS)) return
    cache.delete(name)
    notify(name)
  }
  window.addEventListener("storage", onStorage)
  return () => window.removeEventListener("storage", onStorage)
}

export function liveEntries<T>(m: EntryMap<T>): [string, T][] {
  return Object.entries(m)
    .filter(([, e]) => !e.d)
    .map(([k, e]) => [k, e.v])
}
export function localCounts(): Record<CollectionName, number> {
  const out = {} as Record<CollectionName, number>
  for (const n of COLLECTION_NAMES) out[n] = Object.values(load(n)).filter((e) => !e.d).length
  return out
}
export function getLocalMap(name: CollectionName): EntryMap {
  return load(name)
}
