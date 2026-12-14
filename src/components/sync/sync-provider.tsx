"use client"

import { useEffect } from "react"

import { MergeDialog } from "@/components/sync/merge-dialog"
import { connectUser, flushAll, getBrowserSupabase, startChangeListener, syncNow } from "@/lib/sync/engine"
import { attachStorageListener } from "@/lib/sync/store"

/** 공개 레이아웃에 마운트: 로그인 감지 → 연결, 탭 복귀/온라인 복귀 시 재동기화 */
export function SyncProvider({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    const offChange = startChangeListener()
    const offStorage = attachStorageListener()
    const supabase = getBrowserSupabase()

    let cancelled = false
    const sub = supabase?.auth.onAuthStateChange((event, session) => {
      if (event === "TOKEN_REFRESHED") return
      // 콜백 안에서 supabase 호출을 직접 await하면 교착 가능 → 다음 틱으로 미룬다
      setTimeout(() => {
        if (!cancelled) void connectUser(session?.user.id ?? null)
      }, 0)
    })

    const onVisible = () => {
      if (document.visibilityState === "visible") void syncNow()
    }
    const onOnline = () => void flushAll().then(syncNow)
    document.addEventListener("visibilitychange", onVisible)
    window.addEventListener("online", onOnline)

    return () => {
      cancelled = true
      offChange()
      offStorage()
      sub?.data.subscription.unsubscribe()
      document.removeEventListener("visibilitychange", onVisible)
      window.removeEventListener("online", onOnline)
    }
  }, [])

  return (
    <>
      {children}
      <MergeDialog />
    </>
  )
}
