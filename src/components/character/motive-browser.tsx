"use client"

import { SparklesIcon, StarIcon } from "lucide-react"
import Link from "next/link"
import { useState } from "react"

import { FilterBar, FilterChip, FilterRow } from "@/components/filter-bar"
import { GlossaryText } from "@/components/glossary/glossary-text"
import { Badge } from "@/components/ui/badge"
import { EntityArt } from "@/components/visual/entity-art"
import { IDENTITIES, MOTIVE_REC_TIERS, identityLabel } from "@/lib/constants/game"
import type { getMotives } from "@/lib/data/queries"
import { cn } from "@/lib/utils"

type Motive = Awaited<ReturnType<typeof getMotives>>[number]

export function MotiveBrowser({ motives }: { motives: Motive[] }) {
  const [identity, setIdentity] = useState<string | null>(null)
  const [rarity, setRarity] = useState<number | null>(null)
  const list = motives.filter((m) => (!identity || m.identity === identity) && (!rarity || m.rarity === rarity))

  return (
    <div className="space-y-5">
      <FilterBar activeCount={Number(!!identity) + Number(!!rarity)} onReset={() => { setIdentity(null); setRarity(null) }}>
        <FilterRow label="신분">
          {IDENTITIES.map((i) => (
            <FilterChip key={i.key} on={identity === i.key} onClick={() => setIdentity(identity === i.key ? null : i.key)}>
              {i.label}
            </FilterChip>
          ))}
        </FilterRow>
        <FilterRow label="희귀도">
          {[5, 4, 3].map((r) => (
            <FilterChip key={r} on={rarity === r} onClick={() => setRarity(rarity === r ? null : r)}>
              {r}성
            </FilterChip>
          ))}
        </FilterRow>
      </FilterBar>

      <p className="text-muted-foreground text-sm tabular-nums">
        <span className="text-foreground font-semibold">{list.length}</span> / {motives.length}장
      </p>

      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {list.map((m) => (
          <li
            key={m.id}
            id={m.slug}
            className="group surface-interactive flex scroll-mt-20 flex-col overflow-hidden rounded-2xl target:ring-2 target:ring-primary"
          >
            {/* 캐릭터 도감과 통일된 풀블리드 상단 배너 프레임 */}
            <div className="relative overflow-hidden">
              <EntityArt
                name={m.name_ko}
                src={m.icon_url}
                identity={m.identity}
                rarity={m.rarity}
                kind="motive"
                hideOverlayBadges
                imgClassName="scale-[1.03] group-hover:scale-[1.08]"
                className="aspect-[16/9] rounded-none"
              />
              {m.is_signature ? (
                <span className="bg-primary text-primary-foreground absolute top-2.5 left-2.5 z-10 inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold shadow-xs">
                  <SparklesIcon className="size-3" />
                  전용 동기
                </span>
              ) : null}
              <span
                className={cn(
                  "absolute top-2.5 right-2.5 z-10 inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-[11px] leading-none font-bold",
                  m.rarity === 5 ? "metal-rarity-5" : m.rarity === 4 ? "metal-rarity-4" : "bg-slate-500/85 text-white shadow-xs backdrop-blur-md",
                )}
              >
                {m.rarity}
                <StarIcon className="size-2.5 fill-current" />
              </span>
              <Badge
                variant="secondary"
                className="bg-background/85 text-foreground absolute bottom-2.5 left-2.5 z-10 shadow-xs ring-1 ring-black/10 backdrop-blur-md dark:ring-white/10"
              >
                {identityLabel(m.identity)}
              </Badge>
            </div>

            <div className="flex flex-1 flex-col justify-between gap-2.5 p-4">
              <div className="space-y-1.5">
                <div>
                  <p className="group-hover:text-primary font-bold tracking-tight transition-colors">{m.name_ko}</p>
                  {m.name_en ? <p className="text-muted-foreground text-[11px]">{m.name_en}</p> : null}
                </div>
                {m.passive_desc ? (
                  <p className="text-muted-foreground text-xs leading-relaxed">
                    {m.passive_name ? <span className="text-foreground font-semibold">{m.passive_name} · </span> : null}
                    <GlossaryText>{m.passive_desc}</GlossaryText>
                  </p>
                ) : null}
                {m.obtain_source ? <p className="text-muted-foreground text-[11px]">획득처: {m.obtain_source}</p> : null}
              </div>

              {m.recommendedBy.length ? (
                <ul className="flex flex-wrap gap-1.5 border-t pt-2.5">
                  {m.recommendedBy.map((r) => (
                    <li key={r.slug}>
                      <Link
                        href={`/characters/${r.slug}`}
                        className="bg-muted hover:bg-accent hover:text-accent-foreground inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-medium transition-colors"
                      >
                        {r.name_ko}
                        <span className="opacity-70">· {MOTIVE_REC_TIERS[r.tier]}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}
