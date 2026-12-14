"use client"

import { useSyncExternalStore } from "react"

type Store = { now: number; listeners: Set<() => void>; timer: ReturnType<typeof setInterval> | null }
const stores = new Map<number, Store>()

function getStore(intervalMs: number): Store {
  let s = stores.get(intervalMs)
  if (!s) {
    s = { now: Date.now(), listeners: new Set(), timer: null }
    stores.set(intervalMs, s)
  }
  return s
}

function subscribe(intervalMs: number, cb: () => void) {
  const store = getStore(intervalMs)
  store.listeners.add(cb)
  if (!store.timer) {
    store.now = Date.now()
    store.timer = setInterval(() => {
      store.now = Date.now()
      store.listeners.forEach((l) => l())
    }, intervalMs)
  }
  return () => {
    store.listeners.delete(cb)
    if (store.listeners.size === 0 && store.timer) {
      clearInterval(store.timer)
      store.timer = null
    }
  }
}

/**
 * 현재 시각(ms). 서버/첫 하이드레이션에서는 null(시간 의존 UI를 숨겨 불일치 방지), 이후 interval마다 갱신.
 */
export function useNow(intervalMs = 1000): number | null {
  return useSyncExternalStore(
    (cb) => subscribe(intervalMs, cb),
    () => getStore(intervalMs).now,
    () => null,
  )
}
