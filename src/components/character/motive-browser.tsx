"use client"

import Link from "next/link"
import { useState } from "react"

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
  const chip = (on: boolean) =>
    cn("rounded-full border px-3 py-1 text-xs font-medium transition-colors", on ? "border-primary bg-primary text-primary-foreground" : "bg-card text-muted-foreground hover:border-primary/40")

  return (
    <div className="space-y-5">
      <div className="bg-card space-y-3 rounded-xl border p-4">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-muted-foreground w-14 shrink-0 text-xs font-semibold">신분</span>
          {IDENTITIES.map((i) => <button key={i.key} type="button" aria-pressed={identity === i.key} className={chip(identity === i.key)} onClick={() => setIdentity(identity === i.key ? null : i.key)}>{i.label}</button>)}
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-muted-foreground w-14 shrink-0 text-xs font-semibold">희귀도</span>
          {[5, 4, 3].map((r) => <button key={r} type="button" aria-pressed={rarity === r} className={chip(rarity === r)} onClick={() => setRarity(rarity === r ? null : r)}>{r}성</button>)}
        </div>
      </div>
      <p className="text-muted-foreground text-sm tabular-nums"><span className="text-foreground font-semibold">{list.length}</span> / {motives.length}장</p>
      <ul className="grid gap-3 md:grid-cols-2">
        {list.map((m) => (
          <li key={m.id} id={m.slug} className="bg-card flex scroll-mt-20 gap-3 rounded-xl border p-3 target:ring-2 target:ring-primary">
            <div className="w-20 shrink-0"><EntityArt name={m.name_ko} src={m.icon_url} identity={m.identity} rarity={m.rarity} kind="motive" /></div>
            <div className="min-w-0 flex-1 space-y-1.5">
              <div className="flex flex-wrap items-center gap-1.5">
                <Badge variant="secondary">{identityLabel(m.identity)}</Badge>
                {m.is_signature ? <Badge>전무</Badge> : null}
              </div>
              <p className="font-semibold">{m.name_ko}</p>
              {m.passive_desc ? <p className="text-muted-foreground text-xs leading-relaxed"><span className="text-foreground font-medium">{m.passive_name} · </span><GlossaryText>{m.passive_desc}</GlossaryText></p> : null}
              {m.obtain_source ? <p className="text-muted-foreground text-[11px]">획득: {m.obtain_source}</p> : null}
              {m.recommendedBy.length ? (
                <ul className="flex flex-wrap gap-1 pt-1">
                  {m.recommendedBy.map((r) => (
                    <li key={r.slug}><Link href={`/characters/${r.slug}`} className="bg-muted hover:bg-accent rounded-full px-2 py-0.5 text-[11px]">{r.name_ko} · {MOTIVE_REC_TIERS[r.tier]}</Link></li>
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
