import { cn } from "@/lib/utils"
import { REACTOR_ELEMENTS } from "@/lib/constants/game"
import type { ReactorElement } from "@/types/database"

/** 리액터 속성 파스텔 배지 — 색상은 globals.css의 --element-* 토큰 사용 */
export function ElementBadge({ element, className }: { element: ReactorElement; className?: string }) {
  const label = REACTOR_ELEMENTS.find((e) => e.key === element)?.label ?? element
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
