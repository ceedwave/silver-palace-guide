import { cn } from "@/lib/utils"

/** 단순 가로 막대 (효율% 등). value/max는 0~max 범위 */
export function Bar({
  value,
  max = 100,
  className,
  barClassName,
  label,
}: {
  value: number
  max?: number
  className?: string
  barClassName?: string
  label: string
}) {
  const pct = Math.max(0, Math.min(100, (value / max) * 100))
  return (
    <div
      role="meter"
      aria-label={label}
      aria-valuenow={value}
      aria-valuemin={0}
      aria-valuemax={max}
      className={cn("bg-muted h-2.5 w-full overflow-hidden rounded-full", className)}
    >
      <div className={cn("bg-brand-gradient h-full rounded-full", barClassName)} style={{ width: `${pct}%` }} />
    </div>
  )
}
