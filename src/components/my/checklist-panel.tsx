"use client"

import { CheckIcon } from "lucide-react"

import { CHECKLIST_ITEMS } from "@/lib/constants/game"
import { useCollection } from "@/lib/sync/hooks"
import { currentBucket, formatCountdown, isChecked, nextDailyReset, nextWeeklyReset, type ResetKind } from "@/lib/time/reset"
import { useNow } from "@/lib/use-now"
import { cn } from "@/lib/utils"

function Group({ kind, title, items, now }: { kind: Exclude<ResetKind, "once">; title: string; items: readonly { key: string; label: string }[]; now: number | null }) {
  const { values, set } = useCollection("checklists")
  const resetAt = now === null ? null : kind === "daily" ? nextDailyReset(now) : nextWeeklyReset(now)
  const done = now === null ? 0 : items.filter((i) => isChecked(values[i.key], kind, now)).length

  return (
    <section className="space-y-2">
      <div className="flex items-baseline justify-between gap-2">
        <h3 className="text-sm font-semibold">
          {title} <span className="text-muted-foreground text-xs font-normal tabular-nums">{done}/{items.length}</span>
        </h3>
        <p className="text-muted-foreground text-xs tabular-nums" aria-live="off">
          리셋까지 {resetAt === null || now === null ? "--:--:--" : formatCountdown(resetAt - now)}
        </p>
      </div>
      <ul className="space-y-1.5">
        {items.map((i) => {
          const checked = now !== null && isChecked(values[i.key], kind, now)
          return (
            <li key={i.key}>
              <button
                type="button"
                role="checkbox"
                aria-checked={checked}
                disabled={now === null}
                onClick={() => now !== null && set(i.key, { completed: !checked, reset_bucket: currentBucket(kind, now) })}
                className={cn(
                  "flex w-full items-center gap-3 rounded-lg border px-3 py-2 text-left text-sm transition-colors",
                  checked ? "border-primary/40 bg-accent/60 text-muted-foreground line-through" : "bg-card hover:border-primary/40",
                )}
              >
                <span className={cn("grid size-5 shrink-0 place-items-center rounded-md border", checked ? "bg-primary border-primary text-primary-foreground" : "bg-background")}>
                  {checked ? <CheckIcon className="size-3.5" /> : null}
                </span>
                {i.label}
              </button>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

/** 일일/주간 숙제 + KST 리셋 카운트다운. 완료 기록은 reset_bucket이 현재 버킷과 같을 때만 유효하다. */
export function ChecklistPanel({ compact = false }: { compact?: boolean }) {
  const now = useNow(1000)
  return (
    <div className={cn("grid gap-5", !compact && "md:grid-cols-2")}>
      <Group kind="daily" title="일일 숙제" items={CHECKLIST_ITEMS.daily} now={now} />
      <Group kind="weekly" title="주간 숙제" items={CHECKLIST_ITEMS.weekly} now={now} />
    </div>
  )
}
