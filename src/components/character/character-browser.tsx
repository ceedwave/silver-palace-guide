"use client"

import { SearchIcon, XIcon } from "lucide-react"
import { useSearchParams } from "next/navigation"
import { useMemo, useState } from "react"

import { CharacterCard } from "@/components/character/character-card"
import { FilterBar, FilterChip, FilterRow } from "@/components/filter-bar"
import { ROLE_ICON } from "@/components/visual/symbols"
import { COMBAT_ROLES, IDENTITIES, REACTOR_ELEMENTS } from "@/lib/constants/game"
import type { CharacterListItem } from "@/lib/data/queries"
import type { CombatRole } from "@/types/database"

const norm = (s: string) => s.normalize("NFC").toLowerCase().replace(/\s+/g, "")

function Chips<T extends string | number>({
  label, options, selected, onToggle,
}: {
  label: string
  options: { key: T; label: string }[]
  selected: T[]
  onToggle: (k: T) => void
}) {
  return (
    <FilterRow label={label}>
      {options.map((o) => (
        <FilterChip key={o.key} on={selected.includes(o.key)} onClick={() => onToggle(o.key)}>
          {o.label}
        </FilterChip>
      ))}
    </FilterRow>
  )
}

const toggle = <T,>(list: T[], v: T) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v])
const ELEMENT_KEYS = new Set<string>(REACTOR_ELEMENTS.map((e) => e.key))

/** `/characters?element=ignis,glacies` → 초기 속성 필터 (홈 리액터 속성 바에서 진입) */
export function CharacterBrowserFromUrl({ characters }: { characters: CharacterListItem[] }) {
  const params = useSearchParams()
  const raw = params.get("element") ?? ""
  const initialElements = raw.split(",").filter((k) => ELEMENT_KEYS.has(k))
  return <CharacterBrowser key={initialElements.join(",")} characters={characters} initialElements={initialElements} />
}

export function CharacterBrowser({ characters, initialElements = [] }: { characters: CharacterListItem[]; initialElements?: string[] }) {
  const [q, setQ] = useState("")
  const [elements, setElements] = useState<string[]>(initialElements)
  const [roles, setRoles] = useState<string[]>([])
  const [identities, setIdentities] = useState<string[]>([])
  const [rarities, setRarities] = useState<number[]>([])

  const filtered = useMemo(() => {
    const nq = norm(q)
    return characters.filter((c) => {
      if (elements.length && !elements.includes(c.element)) return false
      if (roles.length && !roles.includes(c.role)) return false
      if (identities.length && !identities.includes(c.identity)) return false
      if (rarities.length && !rarities.includes(c.rarity)) return false
      if (!nq) return true
      return [c.name_ko, c.name_en ?? "", ...c.aliases].some((k) => norm(k).includes(nq))
    })
  }, [characters, q, elements, roles, identities, rarities])

  const activeCount = elements.length + roles.length + identities.length + rarities.length
  const hasFilter = q || activeCount
  const reset = () => {
    setQ("")
    setElements([])
    setRoles([])
    setIdentities([])
    setRarities([])
  }

  return (
    <div className="space-y-5">
      <FilterBar
        activeCount={activeCount}
        onReset={reset}
        search={
          <div className="relative">
            <SearchIcon className="text-muted-foreground absolute top-1/2 left-3 size-4 -translate-y-1/2" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="이름 · 영문명 · 별칭 검색 (예: 신데, Ashley)"
              aria-label="캐릭터 검색"
              className="bg-background/70 focus-visible:ring-ring h-10 w-full rounded-lg border pr-3 pl-9 text-sm outline-none focus-visible:ring-2"
            />
          </div>
        }
      >
        <Chips label="속성" options={REACTOR_ELEMENTS.map((e) => ({ key: e.key, label: e.short }))} selected={elements} onToggle={(k) => setElements((l) => toggle(l, k))} />
        <FilterRow label="포지션">
          {COMBAT_ROLES.map((r) => {
            const Icon = ROLE_ICON[r.key as CombatRole]
            return (
              <FilterChip
                key={r.key}
                on={roles.includes(r.key)}
                onClick={() => setRoles((l) => toggle(l, r.key))}
                className="hover:opacity-90"
                style={{
                  backgroundColor: `var(--role-${r.key}-bg)`,
                  color: `var(--role-${r.key}-fg)`,
                  borderColor: `var(--role-${r.key}-border)`,
                }}
              >
                <Icon className="size-3" />
                {r.label}
              </FilterChip>
            )
          })}
        </FilterRow>
        <Chips label="신분" options={IDENTITIES} selected={identities} onToggle={(k) => setIdentities((l) => toggle(l, k))} />
        <Chips label="희귀도" options={[5, 4].map((r) => ({ key: r, label: `${r}성` }))} selected={rarities} onToggle={(k) => setRarities((l) => toggle(l, k))} />
      </FilterBar>

      <div className="flex items-center justify-between text-sm">
        <p className="text-muted-foreground tabular-nums">
          <span className="text-foreground font-semibold">{filtered.length}</span> / {characters.length}명
        </p>
        {hasFilter ? (
          <button type="button" onClick={reset} className="text-muted-foreground hover:text-foreground flex items-center gap-1 text-xs">
            <XIcon className="size-3.5" />
            필터 초기화
          </button>
        ) : null}
      </div>

      {filtered.length === 0 ? (
        <p className="text-muted-foreground bg-card rounded-xl border border-dashed py-12 text-center text-sm">조건에 맞는 캐릭터가 없습니다.</p>
      ) : (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {filtered.map((c) => (
            <li key={c.id}>
              <CharacterCard c={c} />
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
