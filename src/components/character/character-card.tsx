import Link from "next/link"

import { ElementBadge } from "@/components/element-badge"
import { Badge } from "@/components/ui/badge"
import { EntityArt } from "@/components/visual/entity-art"
import { identityLabel, roleLabel } from "@/lib/constants/game"
import type { CharacterListItem } from "@/lib/data/queries"

export function CharacterCard({ c }: { c: Pick<CharacterListItem, "slug" | "name_ko" | "name_en" | "element" | "role" | "identity" | "rarity" | "avatar_url" | "combat_style"> }) {
  return (
    <Link href={`/characters/${c.slug}`} className="group bg-card hover:border-primary/40 block overflow-hidden rounded-xl border p-2.5 transition-colors">
      <EntityArt name={c.name_ko} src={c.avatar_url} element={c.element} identity={c.identity} role={c.role} rarity={c.rarity} />
      <div className="mt-2.5 space-y-1.5 px-0.5">
        <p className="group-hover:text-primary truncate text-sm font-semibold">{c.name_ko}</p>
        <div className="flex flex-wrap gap-1">
          <ElementBadge element={c.element} className="px-2 py-0 text-[11px]" />
          <Badge variant="outline">{roleLabel(c.role)}</Badge>
          <Badge variant="secondary">{identityLabel(c.identity)}</Badge>
        </div>
      </div>
    </Link>
  )
}
