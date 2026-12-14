import {
  CrownIcon, EyeIcon, Flower2Icon, HeartIcon, LifeBuoyIcon, ShieldHalfIcon, ShieldIcon, SkullIcon, SparklesIcon, SwordIcon,
  type LucideIcon,
} from "lucide-react"

import type { CombatRole, IdentityType, ReactorElement } from "@/types/database"

export const ROLE_ICON: Record<CombatRole, LucideIcon> = {
  dps: SwordIcon,
  suppressor: ShieldIcon,
  support: SparklesIcon,
  healer: HeartIcon,
}

export const IDENTITY_ICON: Record<IdentityType, LucideIcon> = {
  hero: CrownIcon,
  guardian: ShieldHalfIcon,
  outlaw: SkullIcon,
  savior: LifeBuoyIcon,
  victim: Flower2Icon,
  witness: EyeIcon,
}

/** 신분별 대표 톤 — 기존 속성 파스텔 토큰(라이트/다크 대응)을 재사용 */
export const IDENTITY_TONE: Record<IdentityType, ReactorElement> = {
  hero: "fulmen",
  guardian: "radiatio",
  outlaw: "ignis",
  savior: "glacies",
  victim: "gravitas",
  witness: "alba",
}
