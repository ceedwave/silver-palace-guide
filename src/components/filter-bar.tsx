"use client"

import { ChevronDownIcon, SlidersHorizontalIcon, XIcon } from "lucide-react"
import { useId, useState } from "react"

import { cn } from "@/lib/utils"

/** 글래스 필터 바 — 모바일은 칩 영역을 접고 선택 개수를 표시, md 이상은 항상 펼침 */
export function FilterBar({
  activeCount,
  onReset,
  search,
  children,
}: {
  activeCount: number
  onReset?: () => void
  /** 접기와 무관하게 항상 노출되는 상단 영역(검색 입력 등) */
  search?: React.ReactNode
  children: React.ReactNode
}) {
  const [open, setOpen] = useState(false)
  const panelId = useId()

  return (
    <div className="glass space-y-3 rounded-2xl border p-3 shadow-[inset_0_1px_0_var(--surface-highlight),var(--surface-shadow)] md:p-4">
      {search}
      <div className="flex items-center justify-between gap-2 md:hidden">
        <button
          type="button"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={() => setOpen((v) => !v)}
          className="hover:text-primary flex items-center gap-2 text-sm font-semibold"
        >
          <SlidersHorizontalIcon className="size-4" />
          필터
          {activeCount > 0 ? (
            <span className="bg-primary text-primary-foreground rounded-full px-1.5 py-0.5 text-[10px] leading-none font-bold tabular-nums">
              {activeCount}
            </span>
          ) : null}
          <ChevronDownIcon className={cn("text-muted-foreground size-4 transition-transform", open && "rotate-180")} />
        </button>
        {activeCount > 0 && onReset ? (
          <button type="button" onClick={onReset} className="text-muted-foreground hover:text-foreground flex items-center gap-1 text-xs">
            <XIcon className="size-3.5" />
            초기화
          </button>
        ) : null}
      </div>
      <div id={panelId} className={cn("space-y-2.5", open ? "block" : "hidden md:block")}>
        {children}
      </div>
    </div>
  )
}

export function FilterRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <span className="text-muted-foreground w-full shrink-0 text-xs font-semibold sm:w-14">{label}</span>
      {children}
    </div>
  )
}

export function FilterChip({
  on,
  className,
  style,
  children,
  ...props
}: React.ComponentProps<"button"> & { on: boolean }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors",
        on
          ? "border-primary bg-primary text-primary-foreground shadow-[0_0_0_3px_color-mix(in_oklab,var(--primary)_18%,transparent)]"
          : "bg-card/60 text-muted-foreground hover:border-primary/40 hover:text-foreground",
        className,
      )}
      style={on ? undefined : style}
      {...props}
    >
      {children}
    </button>
  )
}
