import { StarIcon } from "lucide-react"
import Link from "next/link"

import { ElementBadge } from "@/components/element-badge"
import { Badge } from "@/components/ui/badge"
import { EntityArt } from "@/components/visual/entity-art"
import { identityLabel, roleLabel } from "@/lib/constants/game"
import type { CharacterListItem } from "@/lib/data/queries"
import { cn } from "@/lib/utils"

export function CharacterCard({
  c,
}: {
  c: Pick<CharacterListItem, "slug" | "name_ko" | "name_en" | "element" | "role" | "identity" | "rarity" | "avatar_url" | "combat_style">
}) {
  return (
    <Link
      href={`/characters/${c.slug}`}
      className="group bg-card hover:border-primary/40 flex flex-col overflow-hidden rounded-2xl border shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md"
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
          imgClassName="scale-[1.06] group-hover:scale-[1.11]"
          className="aspect-[4/5] rounded-none"
        />
        {/* 깔끔한 플로팅 등급·속성 필 */}
        <span
          className={cn(
            "absolute top-2 right-2 z-10 inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-[11px] leading-none font-bold shadow-xs backdrop-blur-md",
            c.rarity === 5 ? "bg-amber-500/90 text-white" : "bg-indigo-500/85 text-white",
          )}
        >
          {c.rarity}
          <StarIcon className="size-2.5 fill-current" />
        </span>
        <ElementBadge
          element={c.element}
          short
          className="absolute bottom-2 left-2 z-10 px-2 py-0.5 text-[11px] shadow-xs ring-1 ring-black/5 backdrop-blur-md dark:ring-white/10"
        />
      </div>

      <div className="flex flex-1 flex-col justify-between gap-2 p-3">
        <div className="min-w-0">
          <p className="group-hover:text-primary truncate text-sm font-bold tracking-tight transition-colors">{c.name_ko}</p>
          {c.name_en ? <p className="text-muted-foreground truncate text-[11px]">{c.name_en}</p> : null}
        </div>
        <div className="flex flex-wrap gap-1">
          <Badge variant="outline" className="px-1.5 py-0 text-[11px] font-medium">
            {roleLabel(c.role)}
          </Badge>
          <Badge variant="secondary" className="px-1.5 py-0 text-[11px] font-medium">
            {identityLabel(c.identity)}
          </Badge>
        </div>
      </div>
    </Link>
  )
}
