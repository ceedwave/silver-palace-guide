import { StarIcon } from "lucide-react"
import Link from "next/link"

import { ElementBadge } from "@/components/element-badge"
import { RoleBadge } from "@/components/role-badge"
import { MetalTierBadge } from "@/components/tier-badge"
import { Badge } from "@/components/ui/badge"
import { EntityArt } from "@/components/visual/entity-art"
import { identityLabel } from "@/lib/constants/game"
import { parseTier } from "@/lib/data/parse"
import type { CharacterListItem } from "@/lib/data/queries"
import { cn } from "@/lib/utils"

export function CharacterCard({
  c,
}: {
  c: Pick<CharacterListItem, "slug" | "name_ko" | "name_en" | "element" | "role" | "identity" | "rarity" | "avatar_url" | "combat_style"> &
    Partial<Pick<CharacterListItem, "base_stats">>
}) {
  const tier = parseTier(c.base_stats)
  const accent = `var(--element-${c.element}-accent)`

  return (
    <Link
      href={`/characters/${c.slug}`}
      className="group surface-interactive flex h-full flex-col overflow-hidden rounded-2xl"
    >
      <div className="relative overflow-hidden">
        <EntityArt
          name={c.name_ko}
          src={c.avatar_url}
          element={c.element}
          identity={c.identity}
          role={c.role}
          rarity={c.rarity}
          hideOverlayBadges
          imgClassName="scale-[1.06] transition-transform duration-500 group-hover:scale-[1.11]"
          className="aspect-[4/5] rounded-none"
        />
        {tier ? <MetalTierBadge tier={tier} className="absolute top-2 left-2 z-10" /> : null}
        <span
          className={cn(
            "absolute top-2 right-2 z-10 inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-[11px] leading-none font-bold",
            c.rarity === 5 ? "metal-rarity-5" : "metal-rarity-4",
          )}
        >
          {c.rarity}
          <StarIcon className="size-2.5 fill-current" />
        </span>
        <ElementBadge
          element={c.element}
          short
          className="absolute bottom-2.5 left-2 z-10 px-2 py-0.5 text-[11px] shadow-xs ring-1 ring-black/5 backdrop-blur-md dark:ring-white/10"
        />
        {/* 2px 속성 악센트 글로우 라인 */}
        <span
          aria-hidden
          className="absolute inset-x-0 bottom-0 z-10 h-0.5 opacity-80 transition-opacity duration-300 group-hover:opacity-100"
          style={{ backgroundColor: accent, boxShadow: `0 0 10px 1px ${accent}` }}
        />
      </div>

      <div className="flex flex-1 flex-col justify-between gap-2 p-3">
        <div className="min-w-0">
          <p className="group-hover:text-primary truncate text-sm font-bold tracking-tight transition-colors">{c.name_ko}</p>
          {c.name_en ? <p className="text-muted-foreground truncate text-[11px]">{c.name_en}</p> : null}
        </div>
        <div className="flex flex-wrap gap-1">
          <RoleBadge role={c.role} className="px-2 py-0 text-[11px]" />
          <Badge variant="secondary" className="px-1.5 py-0 text-[11px] font-medium">
            {identityLabel(c.identity)}
          </Badge>
        </div>
      </div>
    </Link>
  )
}
