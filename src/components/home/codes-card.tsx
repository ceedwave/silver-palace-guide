"use client"

import { CheckIcon, CopyIcon, EyeIcon, EyeOffIcon, GiftIcon } from "lucide-react"
import { useCallback, useEffect, useState } from "react"
import { toast } from "sonner"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import type { HomeCode } from "@/lib/data/queries"
import { cn } from "@/lib/utils"
import { useCollection } from "@/lib/sync/hooks"
import { setItems } from "@/lib/sync/store"
import { useNow } from "@/lib/use-now"

const LEGACY_KEY = "sp:codes:used"

/** 사용 완료 코드: 동기화 컬렉션(checklists)의 `code:<CODE>` 항목 (로그인 시 user_checklists와 연동) */
function useUsedCodes() {
  const { values, set } = useCollection("checklists")
  const used = Object.entries(values)
    .filter(([k, v]) => k.startsWith("code:") && v.completed)
    .map(([k]) => k.slice(5))

  // 기존 localStorage(sp:codes:used) 값을 최초 1회 이전
  useEffect(() => {
    try {
      const raw = localStorage.getItem(LEGACY_KEY)
      if (!raw) return
      const list = JSON.parse(raw)
      if (Array.isArray(list)) {
        setItems(
          "checklists",
          list.filter((x): x is string => typeof x === "string").map((c) => ({ key: `code:${c}`, v: { completed: true, reset_bucket: "once" } })),
        )
      }
      localStorage.removeItem(LEGACY_KEY)
    } catch {
      /* noop */
    }
  }, [])

  const toggle = (code: string) => set(`code:${code}`, { completed: !used.includes(code), reset_bucket: "once" })
  return { used, toggle }
}

function expiryBadge(expiresAt: string | null, now: number | null) {
  if (!expiresAt) return { text: "무기한", tone: "muted" as const }
  if (now === null) return { text: "", tone: "muted" as const }
  const diff = new Date(expiresAt).getTime() - now
  if (diff <= 0) return { text: "만료", tone: "danger" as const }
  const hours = diff / 3_600_000
  if (hours < 24) return { text: `${Math.max(1, Math.ceil(hours))}시간 남음`, tone: "danger" as const }
  const days = Math.ceil(hours / 24)
  return { text: `D-${days}`, tone: days <= 3 ? ("warn" as const) : ("ok" as const) }
}

const TONE = {
  muted: "bg-muted text-muted-foreground",
  ok: "bg-accent text-accent-foreground",
  warn: "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-200",
  danger: "bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-200",
}

export function CodesCard({ codes, compact = false, className }: { codes: HomeCode[]; compact?: boolean; className?: string }) {
  const { used, toggle: toggleUsed } = useUsedCodes()
  const now = useNow(60_000)
  const [showUsed, setShowUsed] = useState(false)
  const [copied, setCopied] = useState<string | null>(null)

  const alive = codes.filter((c) => now === null || !c.expires_at || new Date(c.expires_at).getTime() > now)
  const visible = alive.filter((c) => showUsed || !used.includes(c.code))
  const hiddenCount = alive.filter((c) => used.includes(c.code)).length

  const copy = useCallback(async (code: string) => {
    try {
      await navigator.clipboard.writeText(code)
      setCopied(code)
      toast.success(`${code} 복사 완료`)
      setTimeout(() => setCopied((c) => (c === code ? null : c)), 1500)
    } catch {
      toast.error("복사에 실패했습니다. 코드를 길게 눌러 직접 복사해 주세요.")
    }
  }, [])

  return (
    <Card className={cn("surface ring-0", className)}>
      <CardHeader className="relative">
        <CardTitle id="codes-heading" className="flex items-center gap-2">
          <GiftIcon className="text-primary size-5" />
          활성 리딤코드
        </CardTitle>
        <CardDescription>{compact ? "원클릭 복사 후 게임 쿠폰 입력창에 붙여 넣기" : "코드를 눌러 복사한 뒤 게임 내 쿠폰 입력창에 붙여 넣으세요."}</CardDescription>
        {hiddenCount > 0 ? (
          <Button variant="ghost" size="sm" className="absolute top-3 right-3" onClick={() => setShowUsed((v) => !v)}>
            {showUsed ? <EyeOffIcon className="size-4" /> : <EyeIcon className="size-4" />}
            사용 완료 {hiddenCount}
          </Button>
        ) : null}
      </CardHeader>
      <CardContent>
        {visible.length === 0 ? (
          <p className="text-muted-foreground py-4 text-center text-sm">
            {alive.length === 0 ? "현재 사용할 수 있는 리딤코드가 없습니다." : "모든 코드를 사용 완료 처리했어요. 🎉"}
          </p>
        ) : (
          <ul className={cn("grid gap-2", !compact && "md:grid-cols-2")}>
            {visible.map((c) => {
              const isUsed = used.includes(c.code)
              const badge = expiryBadge(c.expires_at, now)
              return (
                <li key={c.id} className={cn("bg-background/60 flex flex-col gap-2 rounded-xl border p-3 shadow-[inset_0_1px_0_var(--surface-highlight)]", isUsed && "opacity-60")}>
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => copy(c.code)}
                      className="group/copy hover:text-primary flex min-w-0 items-center gap-2 text-left font-mono text-sm font-bold break-all"
                      aria-label={`${c.code} 복사`}
                    >
                      <span className="bg-primary/10 text-primary group-hover/copy:bg-primary group-hover/copy:text-primary-foreground grid size-7 shrink-0 place-items-center rounded-lg transition-colors">
                        {copied === c.code ? <CheckIcon className="size-4" /> : <CopyIcon className="size-3.5" />}
                      </span>
                      {c.code}
                    </button>
                    {badge.text ? (
                      <Badge className={cn("tabular-nums", TONE[badge.tone])} variant="secondary">
                        {badge.text}
                      </Badge>
                    ) : null}
                  </div>
                  <p className="text-muted-foreground text-xs leading-relaxed">{c.rewards}</p>
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground text-[11px] tabular-nums">
                      {c.expires_at ? `~ ${new Date(c.expires_at).toLocaleDateString("ko-KR", { timeZone: "Asia/Seoul", month: "long", day: "numeric" })}` : ""}
                    </span>
                    <label className="flex cursor-pointer items-center gap-1.5 text-xs">
                      <input type="checkbox" checked={isUsed} onChange={() => toggleUsed(c.code)} className="accent-[var(--primary)]" />
                      사용 완료
                    </label>
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  )
}
