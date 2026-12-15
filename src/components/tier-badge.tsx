import { cn } from "@/lib/utils"

/** SS=골드 · S=실버 · A계열=브론즈 · 그 외=스틸 */
function tierTone(tier: string) {
  if (tier.startsWith("SS")) return "ss"
  if (tier.startsWith("S")) return "s"
  if (tier.startsWith("A")) return "a"
  return "b"
}

/** base_stats.tier 메탈릭 티어 배지 (색상은 globals.css의 --tier-* 토큰) */
export function MetalTierBadge({ tier, className }: { tier: string; className?: string }) {
  const tone = tierTone(tier)
  return (
    <span
      title={`${tier} 티어`}
      className={cn(
        "inline-flex items-center rounded-md px-1.5 py-0.5 text-[11px] leading-none font-black tracking-wide",
        className,
      )}
      style={{
        backgroundImage: `linear-gradient(135deg, var(--tier-${tone}-from), var(--tier-${tone}-to))`,
        color: `var(--tier-${tone}-fg)`,
        boxShadow: "inset 0 1px 0 rgba(255,255,255,0.5), 0 1px 2px rgba(0,0,0,0.25)",
      }}
    >
      {tier}
    </span>
  )
}
