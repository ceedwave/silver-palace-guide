"use client"

import { CloudIcon, CloudOffIcon, LoaderIcon, TriangleAlertIcon } from "lucide-react"

import { useHydrated, useSyncStatus } from "@/lib/sync/hooks"
import { syncNow } from "@/lib/sync/engine"
import { cn } from "@/lib/utils"

export function SyncIndicator({ className }: { className?: string }) {
  const s = useSyncStatus()
  const hydrated = useHydrated()
  if (!hydrated) return null
  const view =
    s.state === "local"
      ? { Icon: CloudOffIcon, text: "이 기기에만 저장 중", tone: "text-muted-foreground" }
      : s.state === "syncing"
        ? { Icon: LoaderIcon, text: "동기화 중…", tone: "text-primary", spin: true }
        : s.state === "error"
          ? { Icon: TriangleAlertIcon, text: `동기화 대기 ${s.pending}건 (재시도 중)`, tone: "text-amber-600 dark:text-amber-300" }
          : { Icon: CloudIcon, text: s.pending > 0 ? `저장 대기 ${s.pending}건` : "동기화됨", tone: "text-emerald-600 dark:text-emerald-300" }
  return (
    <button
      type="button"
      onClick={() => void syncNow()}
      disabled={s.state === "local"}
      title="지금 동기화"
      className={cn("inline-flex items-center gap-1.5 text-xs font-medium tabular-nums", view.tone, className)}
    >
      <view.Icon className={cn("size-3.5", view.spin && "animate-spin")} />
      {view.text}
    </button>
  )
}
