import { ROLE_ICON } from "@/components/visual/symbols"
import { roleLabel } from "@/lib/constants/game"
import { cn } from "@/lib/utils"
import type { CombatRole } from "@/types/database"

/** 4대 포지션(역할군) 컬러 아이콘 + 틴트 아웃라인 배지 (속성 Fill 배지와 시각 계층 분리) */
export function RoleBadge({ role, className }: { role: CombatRole; className?: string }) {
  const Icon = ROLE_ICON[role]
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium",
        className,
      )}
      style={{
        backgroundColor: `var(--role-${role}-bg)`,
        color: `var(--role-${role}-fg)`,
        borderColor: `var(--role-${role}-border)`,
      }}
    >
      <Icon className="size-3 shrink-0" />
      {roleLabel(role)}
    </span>
  )
}
