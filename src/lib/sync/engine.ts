"use client"

import { createBrowserClient } from "@supabase/ssr"
import type { SupabaseClient } from "@supabase/supabase-js"
import { toast } from "sonner"

import { getSupabasePublicEnv } from "@/lib/env"
import { COLLECTIONS, COLLECTION_NAMES, type CollectionName } from "@/lib/sync/collections"
import { mergeItems, pullMerge, type CloudMap, type EntryMap, type MergePolicy } from "@/lib/sync/merge"
import {
  clearAllSyncData, dropItems, getLocalMap, getMeta, localCounts, markSynced, onLocalChange, replaceCollection, setMeta,
} from "@/lib/sync/store"
import { setSyncStatus, requestMergeChoice } from "@/lib/sync/status"

/**
 * 동기화 엔진.
 *  - 최초 연결: 클라우드가 비어 있으면 자동 업로드 / 둘 다 있으면 병합 모달 / 로컬이 비어 있으면 내려받기
 *  - 이후: 항목 단위 Upsert(낙관적 UI, 컬렉션별 디바운스), 탭 복귀(visibilitychange) 시 전체 조회 후 병합(삭제 포함)
 *  - 계정 격리: meta.linkedUserId와 다른 계정이 로그인하면 이전 계정의 로컬 캐시를 비우고 시작
 */

let client: SupabaseClient | null = null
let userId: string | null = null
let linked = false
let busy: Promise<void> | null = null
const timers = new Map<CollectionName, ReturnType<typeof setTimeout>>()
let retryTimer: ReturnType<typeof setTimeout> | null = null
let warned = false

function db(): SupabaseClient | null {
  if (client) return client
  const env = getSupabasePublicEnv()
  if (!env) return null
  client = createBrowserClient(env.url, env.anonKey) as unknown as SupabaseClient
  return client
}

export function getBrowserSupabase() {
  return db()
}

function pendingKeys(name: CollectionName): string[] {
  const m = getLocalMap(name)
  return Object.keys(m).filter((k) => m[k].s !== true)
}
function pendingTotal() {
  return COLLECTION_NAMES.reduce((n, c) => n + pendingKeys(c).length, 0)
}
function refreshStatus(state?: "idle" | "syncing" | "error" | "local") {
  setSyncStatus({ pending: pendingTotal(), ...(state ? { state } : {}) })
}

async function fetchCloud(name: CollectionName): Promise<CloudMap> {
  const d = COLLECTIONS[name]
  const { data, error } = await db()!.from(d.table).select("*").eq("user_id", userId!)
  if (error) throw new Error(`${d.table}: ${error.message}`)
  const out: CloudMap = {}
  for (const row of data ?? []) {
    const r = row as Record<string, unknown>
    const t = Date.parse(String(r.updated_at ?? "")) || 0
    out[String(r[d.keyCol])] = { v: d.fromRow(r), t }
  }
  return out
}

const isPermanent = (code?: string) => !!code && /^(22|23|42)/.test(code)

async function upsertKeys(name: CollectionName, keys: string[]) {
  const d = COLLECTIONS[name]
  const local = getLocalMap(name)
  const live = keys.filter((k) => local[k] && !local[k].d)
  const dead = keys.filter((k) => local[k]?.d)
  const supabase = db()!

  if (live.length) {
    const rows = live.map((k) => ({ user_id: userId, [d.keyCol]: k, ...d.toRow(local[k].v as never) }))
    const opts = { onConflict: `user_id,${d.keyCol}` }
    const { error } = await supabase.from(d.table).upsert(rows, opts)
    if (!error) markSynced(name, live.map((k) => ({ key: k, t: local[k].t })))
    else {
      // 배치 실패: 항목별로 재시도해 영구 오류(제약 위반 등)만 격리
      const rejected: string[] = []
      let transient: Error | null = null
      for (let i = 0; i < live.length; i++) {
        const { error: e } = await supabase.from(d.table).upsert([rows[i]], opts)
        if (!e) markSynced(name, [{ key: live[i], t: local[live[i]].t }])
        else if (isPermanent((e as { code?: string }).code)) rejected.push(live[i])
        else transient = new Error(e.message)
      }
      if (rejected.length) {
        dropItems(name, rejected)
        toast.error("일부 항목이 서버 검증에서 거부되어 되돌렸습니다.", { description: `${d.table} · ${rejected.length}건` })
      }
      if (transient) throw transient
    }
  }
  if (dead.length) {
    const { error } = await supabase.from(d.table).delete().eq("user_id", userId!).in(d.keyCol, dead)
    if (error) throw new Error(error.message)
    markSynced(name, [], dead)
  }
}

async function flushCollection(name: CollectionName) {
  const keys = pendingKeys(name)
  if (keys.length) await upsertKeys(name, keys)
}

function scheduleRetry() {
  if (retryTimer) return
  retryTimer = setTimeout(() => {
    retryTimer = null
    void flushAll()
  }, 8000)
}

export async function flushAll() {
  if (!linked || !userId || !db()) return
  setSyncStatus({ state: "syncing" })
  try {
    for (const n of COLLECTION_NAMES) await flushCollection(n)
    warned = false
    setSyncStatus({ state: "idle", pending: pendingTotal(), lastSyncedAt: Date.now() })
  } catch (e) {
    setSyncStatus({ state: "error", pending: pendingTotal() })
    if (!warned) {
      warned = true
      toast.error("동기화에 실패했어요. 변경 내용은 이 기기에 보관되며 자동으로 다시 시도합니다.", {
        description: e instanceof Error ? e.message : undefined,
      })
    }
    scheduleRetry()
  }
}

/** 클라우드 전체 조회 → 병합 (탭 복귀 / 주기적 재동기화) */
export async function syncNow() {
  if (!linked || !userId || !db()) return
  if (busy) return busy
  busy = (async () => {
    setSyncStatus({ state: "syncing" })
    try {
      const uploads: [CollectionName, string[]][] = []
      const deletes: [CollectionName, string[]][] = []
      for (const n of COLLECTION_NAMES) {
        const cloud = await fetchCloud(n)
        const local = getLocalMap(n)
        const pending = new Set(pendingKeys(n))
        const r = pullMerge(local, cloud, pending, COLLECTIONS[n].deletable)
        replaceCollection(n, r.next)
        if (r.toUpsert.length) uploads.push([n, r.toUpsert])
        if (r.toDelete.length) deletes.push([n, r.toDelete])
      }
      for (const [n, keys] of [...uploads, ...deletes]) await upsertKeys(n, keys)
      setSyncStatus({ state: "idle", pending: pendingTotal(), lastSyncedAt: Date.now() })
    } catch (e) {
      setSyncStatus({ state: "error", pending: pendingTotal() })
      console.warn("[sync] 재동기화 실패", e)
      scheduleRetry()
    } finally {
      busy = null
    }
  })()
  return busy
}

async function firstLink(uid: string) {
  const clouds = {} as Record<CollectionName, CloudMap>
  for (const n of COLLECTION_NAMES) clouds[n] = await fetchCloud(n)
  const cloudCount = COLLECTION_NAMES.reduce((s, n) => s + Object.keys(clouds[n]).length, 0)
  const counts = localCounts()
  const localCount = COLLECTION_NAMES.reduce((s, n) => s + counts[n], 0)

  let policy: MergePolicy = "merge"
  if (localCount === 0) policy = "cloud"
  else if (cloudCount === 0) policy = "local"
  else {
    const choice = await requestMergeChoice({ local: localCount, cloud: cloudCount })
    if (!choice) return false // 취소: 연결하지 않고 로컬로만 사용
    policy = choice
  }

  const uploads: [CollectionName, string[]][] = []
  const deletes: [CollectionName, string[]][] = []
  for (const n of COLLECTION_NAMES) {
    const r = mergeItems(getLocalMap(n) as EntryMap, clouds[n], policy)
    replaceCollection(n, r.next)
    if (r.toUpsert.length) uploads.push([n, r.toUpsert])
    if (r.toDelete.length) deletes.push([n, r.toDelete])
  }
  setMeta({ linkedUserId: uid })
  linked = true
  for (const [n, keys] of uploads) await upsertKeys(n, keys)
  for (const [n, keys] of deletes) {
    const { error } = await db()!.from(COLLECTIONS[n].table).delete().eq("user_id", uid).in(COLLECTIONS[n].keyCol, keys)
    if (error) throw new Error(error.message)
  }
  if (policy === "local" && localCount > 0 && cloudCount === 0) toast.success("이 기기의 데이터를 계정에 업로드했습니다.")
  return true
}

/** 로그인 사용자 변경 시 호출 */
export async function connectUser(uid: string | null) {
  if (uid === userId && (linked || uid === null)) return
  userId = uid
  linked = false
  if (!uid || !db()) {
    setSyncStatus({ state: "local", userId: null, pending: 0 })
    return
  }
  const meta = getMeta()
  if (meta.linkedUserId && meta.linkedUserId !== uid) {
    // 다른 계정의 로컬 캐시가 남아 있다 → 섞이지 않도록 비우고 새로 시작
    clearAllSyncData()
    setMeta({ linkedUserId: null })
  }
  setSyncStatus({ state: "syncing", userId: uid })
  try {
    if (getMeta().linkedUserId === uid) {
      linked = true
      await syncNow()
    } else {
      const ok = await firstLink(uid)
      setSyncStatus({ state: ok ? "idle" : "local", pending: pendingTotal(), lastSyncedAt: ok ? Date.now() : null })
    }
  } catch (e) {
    linked = getMeta().linkedUserId === uid
    setSyncStatus({ state: "error", pending: pendingTotal() })
    toast.error("데이터 동기화를 시작하지 못했어요.", { description: e instanceof Error ? e.message : undefined })
    scheduleRetry()
  }
}

/** 회원 탈퇴 성공 시: 로컬 동기화 데이터와 연결 상태를 모두 초기화 */
export function resetAfterAccountDeletion() {
  userId = null
  linked = false
  clearAllSyncData()
  setSyncStatus({ state: "local", userId: null, pending: 0, lastSyncedAt: null })
}

/** 변경 감지 → 컬렉션별 디바운스 업로드 */
export function startChangeListener() {
  return onLocalChange((name) => {
    refreshStatus()
    if (!linked) return
    const prev = timers.get(name)
    if (prev) clearTimeout(prev)
    timers.set(
      name,
      setTimeout(() => {
        timers.delete(name)
        void flushAll()
      }, COLLECTIONS[name].debounceMs),
    )
  })
}
