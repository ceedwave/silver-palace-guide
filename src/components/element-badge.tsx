import { cn } from "@/lib/utils"
import { REACTOR_ELEMENTS } from "@/lib/constants/game"
import type { ReactorElement } from "@/types/database"

/** 리액터 속성 파스텔 배지 — 색상은 globals.css의 --element-* 토큰 사용 */
export function ElementBadge({ element, short = false, className }: { element: ReactorElement; short?: boolean; className?: string }) {
  const entry = REACTOR_ELEMENTS.find((e) => e.key === element)
  const label = (short ? entry?.short : entry?.label) ?? element
  return (
    <span
      className={cn("inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold", className)}
      style={{
        backgroundColor: `var(--element-${element}-bg)`,
        color: `var(--element-${element}-fg)`,
      }}
    >
      {label}
    </span>
  )
}
