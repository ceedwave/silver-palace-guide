"use client"

import { useMemo, useState } from "react"

import Link from "next/link"

import { FilterBar, FilterChip, FilterRow } from "@/components/filter-bar"
import { PartyCard } from "@/components/party/party-card"
import { Badge } from "@/components/ui/badge"
import { matchParty } from "@/lib/builder/party"
import { parseMembers } from "@/lib/data/parse"
import { useCollection, useHydrated } from "@/lib/sync/hooks"
import { PARTY_TIERS, REACTOR_ELEMENTS } from "@/lib/constants/game"
import type { getParties } from "@/lib/data/queries"

type Data = Awaited<ReturnType<typeof getParties>>

export function PartyBrowser({ parties, characters }: Data) {
  const [tier, setTier] = useState<string | null>(null)
  const [element, setElement] = useState<string | null>(null)
  const [mine, setMine] = useState(false)
  const hydrated = useHydrated()
  const roster = useCollection("roster")
  const ownedIds = useMemo(() => new Set(Object.entries(roster.values).filter(([, v]) => v.owned).map(([k]) => k)), [roster.values])
  const matches = useMemo(() => {
    const m = new Map<string, ReturnType<typeof matchParty>>()
    for (const p of parties) m.set(p.id, matchParty(parseMembers(p.members).map((x) => ({ slot: x.slot, characterId: x.characterId, altIds: x.altIds })), ownedIds))
    return m
  }, [parties, ownedIds])
  const map = useMemo(() => new Map(characters.map((c) => [c.id, c])), [characters])
  const list = parties.filter((p) => (!tier || p.tier_type === tier) && (!element || p.main_element === element) && (!mine || matches.get(p.id)?.ok))

  return (
    <div className="space-y-5">
      <FilterBar
        activeCount={Number(!!tier) + Number(!!element) + Number(mine)}
        onReset={() => { setTier(null); setElement(null); setMine(false) }}
      >
        <FilterRow label="분류">
          <FilterChip on={!tier} onClick={() => setTier(null)}>전체</FilterChip>
          {PARTY_TIERS.map((t) => (
            <FilterChip key={t.key} on={tier === t.key} onClick={() => setTier(tier === t.key ? null : t.key)}>{t.label}</FilterChip>
          ))}
        </FilterRow>
        <FilterRow label="속성">
          <FilterChip on={!element} onClick={() => setElement(null)}>전체</FilterChip>
          {REACTOR_ELEMENTS.map((e) => (
            <FilterChip key={e.key} on={element === e.key} onClick={() => setElement(element === e.key ? null : e.key)}>{e.short}</FilterChip>
          ))}
        </FilterRow>
        <FilterRow label="내 박스">
          <FilterChip on={mine} onClick={() => setMine(!mine)}>내 보유 캐릭터로 짤 수 있는 파티</FilterChip>
          {mine && hydrated && ownedIds.size === 0 ? (
            <span className="text-muted-foreground text-xs">보유 캐릭터가 없어요. <Link href="/my" className="text-primary underline">내 정보</Link>에서 체크하세요.</span>
          ) : null}
        </FilterRow>
      </FilterBar>
      <p className="text-muted-foreground text-sm tabular-nums"><span className="text-foreground font-semibold">{list.length}</span>개 파티</p>
      {list.length === 0 ? (
        <p className="text-muted-foreground bg-card rounded-xl border border-dashed py-12 text-center text-sm">조건에 맞는 파티가 없습니다.</p>
      ) : (
        <ul className="grid gap-4 md:grid-cols-2">
          {list.map((p) => (
            <li key={p.id} className="h-full">
              <PartyCard
                party={p}
                characters={map}
                extra={mine && matches.get(p.id)?.usesAlt ? <Badge className="bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-200" variant="secondary">대체 캐릭터 포함</Badge> : null}
                slotMatch={mine ? matches.get(p.id)?.slots : undefined}
              />
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
