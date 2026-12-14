"use client"

import { ChevronDownIcon } from "lucide-react"
import { useState } from "react"

import { ElementBadge } from "@/components/element-badge"
import { EntityArt } from "@/components/visual/entity-art"
import { Input } from "@/components/ui/input"
import { ascensionStageForLevel, MAX_LEVEL } from "@/lib/calc/materials"
import type { CharacterListItem } from "@/lib/data/queries"
import type { RosterValue } from "@/lib/sync/collections"
import { useCollection } from "@/lib/sync/hooks"
import { cn } from "@/lib/utils"

export const defaultRoster = (): RosterValue => ({
  owned: true,
  constellation: 0,
  current_level: 1,
  target_level: 80,
  skill_levels: { basic: 1, active: 1, ult: 1 },
  target_skills: { basic: 8, active: 8, ult: 8 },
  equipped_motive_id: null,
})

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, Number.isFinite(n) ? Math.round(n) : lo))

function Num({ label, value, min, max, onChange }: { label: string; value: number; min: number; max: number; onChange: (n: number) => void }) {
  return (
    <label className="space-y-1 text-xs">
      <span className="text-muted-foreground">{label}</span>
      <Input
        type="number"
        inputMode="numeric"
        min={min}
        max={max}
        value={value}
        onChange={(e) => onChange(clamp(Number(e.target.value), min, max))}
        className="h-8 tabular-nums"
      />
    </label>
  )
}

const SKILLS = [
  ["basic", "평타"],
  ["active", "스킬"],
  ["ult", "궁극기"],
] as const

/** 내 보유 캐릭터(user_roster) 편집. onlyOwned면 보유 캐릭터만 표시(계산기용) */
export function RosterEditor({ characters, onlyOwned = false }: { characters: CharacterListItem[]; onlyOwned?: boolean }) {
  const { values, set } = useCollection("roster")
  const [open, setOpen] = useState<string | null>(null)
  const list = onlyOwned ? characters.filter((c) => values[c.id]?.owned) : characters

  if (list.length === 0) {
    return <p className="text-muted-foreground bg-card rounded-xl border border-dashed py-10 text-center text-sm">보유한 캐릭터가 없습니다. 내 정보에서 보유 캐릭터를 체크해 주세요.</p>
  }

  return (
    <ul className="grid gap-2 md:grid-cols-2">
      {list.map((c) => {
        const r = values[c.id]
        const owned = !!r?.owned
        const cur = r ?? defaultRoster()
        const patch = (p: Partial<RosterValue>) => set(c.id, { ...cur, ...p, owned: p.owned ?? true })
        const expanded = open === c.id && owned
        return (
          <li key={c.id} className={cn("bg-card rounded-xl border p-3 transition-colors", owned && "border-primary/30")}>
            <div className="flex items-center gap-3">
              <div className="w-11 shrink-0">
                <EntityArt name={c.name_ko} src={c.avatar_url} element={c.element} identity={c.identity} role={c.role} className="rounded-lg" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold">{c.name_ko}</p>
                <div className="mt-0.5 flex items-center gap-1.5">
                  <ElementBadge element={c.element} />
                  <span className="text-muted-foreground text-[11px] tabular-nums">★{c.rarity}</span>
                  {owned ? (
                    <span className="text-muted-foreground text-[11px] tabular-nums">
                      돌파 {cur.constellation} · Lv {cur.current_level}→{cur.target_level}
                    </span>
                  ) : null}
                </div>
              </div>
              <label className="flex cursor-pointer items-center gap-1.5 text-xs">
                <input
                  type="checkbox"
                  checked={owned}
                  onChange={(e) => patch({ owned: e.target.checked })}
                  className="accent-[var(--primary)]"
                />
                보유
              </label>
              {owned ? (
                <button
                  type="button"
                  aria-label={`${c.name_ko} 육성 설정 ${expanded ? "접기" : "펼치기"}`}
                  aria-expanded={expanded}
                  onClick={() => setOpen(expanded ? null : c.id)}
                  className="text-muted-foreground hover:text-foreground rounded-md p-1"
                >
                  <ChevronDownIcon className={cn("size-4 transition-transform", expanded && "rotate-180")} />
                </button>
              ) : null}
            </div>
            {expanded ? (
              <div className="mt-3 space-y-3 border-t pt-3">
                <div className="grid grid-cols-3 gap-2">
                  <Num label="돌파(명함~6)" value={cur.constellation} min={0} max={6} onChange={(n) => patch({ constellation: n })} />
                  <Num label="현재 레벨" value={cur.current_level} min={1} max={MAX_LEVEL} onChange={(n) => patch({ current_level: n })} />
                  <Num label="목표 레벨" value={cur.target_level} min={1} max={MAX_LEVEL} onChange={(n) => patch({ target_level: n })} />
                </div>
                <p className="text-muted-foreground text-[11px] tabular-nums">
                  돌파 단계(재화 계산 기준): {ascensionStageForLevel(cur.current_level)} → {ascensionStageForLevel(cur.target_level)}
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {SKILLS.map(([k, label]) => (
                    <div key={k} className="space-y-1.5">
                      <Num label={`${label} 현재`} value={cur.skill_levels[k]} min={1} max={10} onChange={(n) => patch({ skill_levels: { ...cur.skill_levels, [k]: n } })} />
                      <Num label={`${label} 목표`} value={cur.target_skills[k]} min={1} max={10} onChange={(n) => patch({ target_skills: { ...cur.target_skills, [k]: n } })} />
                    </div>
                  ))}
                </div>
              </div>
            ) : null}
          </li>
        )
      })}
    </ul>
  )
}
