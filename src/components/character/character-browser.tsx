"use client"

import { SearchIcon, XIcon } from "lucide-react"
import { useMemo, useState } from "react"

import { CharacterCard } from "@/components/character/character-card"
import { ROLE_ICON } from "@/components/visual/symbols"
import { COMBAT_ROLES, IDENTITIES, REACTOR_ELEMENTS } from "@/lib/constants/game"
import type { CharacterListItem } from "@/lib/data/queries"
import { cn } from "@/lib/utils"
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
    <div className="flex flex-wrap items-center gap-1.5">
      <span className="text-muted-foreground w-14 shrink-0 text-xs font-semibold">{label}</span>
      {options.map((o) => {
        const on = selected.includes(o.key)
        return (
          <button
            key={o.key}
            type="button"
            aria-pressed={on}
            onClick={() => onToggle(o.key)}
            className={cn(
              "rounded-full border px-3 py-1 text-xs font-medium transition-colors",
              on ? "border-primary bg-primary text-primary-foreground" : "bg-card text-muted-foreground hover:border-primary/40",
            )}
          >
            {o.label}
          </button>
        )
      })}
    </div>
  )
}

const toggle = <T,>(list: T[], v: T) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v])

export function CharacterBrowser({ characters }: { characters: CharacterListItem[] }) {
  const [q, setQ] = useState("")
  const [elements, setElements] = useState<string[]>([])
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

  const hasFilter = q || elements.length || roles.length || identities.length || rarities.length
  const reset = () => {
    setQ("")
    setElements([])
    setRoles([])
    setIdentities([])
    setRarities([])
  }

  return (
    <div className="space-y-5">
      <div className="bg-card space-y-3 rounded-xl border p-4">
        <div className="relative">
          <SearchIcon className="text-muted-foreground absolute top-1/2 left-3 size-4 -translate-y-1/2" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="이름 · 영문명 · 별칭 검색 (예: 신데, Ashley)"
            aria-label="캐릭터 검색"
            className="bg-background focus-visible:ring-ring h-10 w-full rounded-lg border pr-3 pl-9 text-sm outline-none focus-visible:ring-2"
          />
        </div>
        <Chips label="속성" options={REACTOR_ELEMENTS.map((e) => ({ key: e.key, label: e.short }))} selected={elements} onToggle={(k) => setElements((l) => toggle(l, k))} />
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-muted-foreground w-14 shrink-0 text-xs font-semibold">포지션</span>
          {COMBAT_ROLES.map((r) => {
            const on = roles.includes(r.key)
            const Icon = ROLE_ICON[r.key as CombatRole]
            return (
              <button
                key={r.key}
                type="button"
                aria-pressed={on}
                onClick={() => setRoles((l) => toggle(l, r.key))}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                  on ? "border-primary bg-primary text-primary-foreground" : "hover:opacity-90",
                )}
                style={
                  on
                    ? undefined
                    : {
                        backgroundColor: `var(--role-${r.key}-bg)`,
                        color: `var(--role-${r.key}-fg)`,
                        borderColor: `var(--role-${r.key}-border)`,
                      }
                }
              >
                <Icon className="size-3" />
                {r.label}
              </button>
            )
          })}
        </div>
        <Chips label="신분" options={IDENTITIES} selected={identities} onToggle={(k) => setIdentities((l) => toggle(l, k))} />
        <Chips label="희귀도" options={[5, 4].map((r) => ({ key: r, label: `${r}성` }))} selected={rarities} onToggle={(k) => setRarities((l) => toggle(l, k))} />
      </div>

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
