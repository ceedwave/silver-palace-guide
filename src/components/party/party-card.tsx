import Link from "next/link"

import { ElementBadge } from "@/components/element-badge"
import { Badge } from "@/components/ui/badge"
import { EntityArt } from "@/components/visual/entity-art"
import { PARTY_TIERS } from "@/lib/constants/game"
import { parseMembers } from "@/lib/data/parse"
import type { PartyPresetRow } from "@/types/database"

type CharLite = { id: string; name_ko: string; element: Parameters<typeof EntityArt>[0]["element"]; role: Parameters<typeof EntityArt>[0]["role"]; identity: Parameters<typeof EntityArt>[0]["identity"]; rarity: number; avatar_url: string | null }

export const tierLabel = (t: PartyPresetRow["tier_type"]) => PARTY_TIERS.find((x) => x.key === t)?.label ?? t

export function TierBadge({ tier }: { tier: PartyPresetRow["tier_type"] }) {
  return (
    <Badge variant={tier === "biS" ? "default" : tier === "alternative" ? "secondary" : "outline"}>{tierLabel(tier)}</Badge>
  )
}

export function PartyCard({
  party,
  characters,
  extra,
  slotMatch,
}: {
  party: PartyPresetRow
  characters: Map<string, CharLite>
  /** 예: "대체 가능" 배지 */
  extra?: React.ReactNode
  /** 내 박스 필터 사용 시 슬롯별 매칭 결과 */
  slotMatch?: { slot: number; status: "owned" | "alt" | "missing"; usedId: string | null }[]
}) {
  const members = parseMembers(party.members)
  return (
    <Link href={`/parties/${party.slug}`} className="group bg-card hover:border-primary/40 block space-y-3 rounded-xl border p-4 transition-colors">
      <div className="flex flex-wrap items-center gap-1.5">
        <TierBadge tier={party.tier_type} />
        {party.main_element ? <ElementBadge element={party.main_element} /> : null}
        {extra}
      </div>
      <p className="group-hover:text-primary font-semibold [text-wrap:balance]">{party.title}</p>
      <div className="flex gap-2">
        {members.map((m) => {
          const c = characters.get(m.characterId)
          return (
            <div key={m.slot} className="w-1/4 max-w-16 text-center">
              {c ? (
                <EntityArt name={c.name_ko} src={c.avatar_url} element={c.element} identity={c.identity} role={c.role} className="rounded-lg" />
              ) : (
                <EntityArt name="?" className="rounded-lg" />
              )}
              <p className="mt-1 truncate text-[11px]">{c?.name_ko ?? "미상"}</p>
              {slotMatch?.find((x) => x.slot === m.slot)?.status === "alt" ? (
                <span className="text-[10px] font-semibold text-sky-700 dark:text-sky-300">대체 가능</span>
              ) : null}
            </div>
          )
        })}
      </div>
      {party.summary ? <p className="text-muted-foreground line-clamp-2 text-xs leading-relaxed">{party.summary}</p> : null}
    </Link>
  )
}
