"use client"

import type { MergePolicy } from "@/lib/sync/merge"

export type SyncStatus = {
  state: "local" | "idle" | "syncing" | "error"
  userId: string | null
  pending: number
  lastSyncedAt: number | null
}
export type MergeRequest = { local: number; cloud: number; resolve: (choice: MergePolicy | null) => void }

let status: SyncStatus = { state: "local", userId: null, pending: 0, lastSyncedAt: null }
let mergeReq: MergeRequest | null = null
const listeners = new Set<() => void>()
const emit = () => listeners.forEach((l) => l())

export const subscribeStatus = (cb: () => void) => {
  listeners.add(cb)
  return () => listeners.delete(cb)
}
export const getStatus = () => status
export const getMergeRequest = () => mergeReq

export function setSyncStatus(patch: Partial<SyncStatus>) {
  status = { ...status, ...patch }
  emit()
}

export function requestMergeChoice(counts: { local: number; cloud: number }): Promise<MergePolicy | null> {
  return new Promise((resolve) => {
    mergeReq = {
      ...counts,
      resolve: (c) => {
        mergeReq = null
        emit()
        resolve(c)
      },
    }
    emit()
  })
}
