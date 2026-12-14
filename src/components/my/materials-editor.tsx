"use client"

import { Input } from "@/components/ui/input"
import { useCollection } from "@/lib/sync/hooks"
import type { MaterialRow } from "@/types/database"

const CATEGORY_LABEL: Record<string, string> = {
  exp: "경험치", ascension: "돌파", skill: "스킬", boss: "보스", currency: "재화", motive: "동기 카드",
}

/** 보유 재화(user_materials) 편집 */
export function MaterialsEditor({ materials }: { materials: MaterialRow[] }) {
  const { values, set } = useCollection("materials")
  if (materials.length === 0) return <p className="text-muted-foreground text-sm">등록된 재화가 없습니다.</p>
  return (
    <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
      {materials.map((m) => (
        <li key={m.id} className="bg-card flex items-center gap-3 rounded-xl border p-3">
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">{m.name_ko}</p>
            <p className="text-muted-foreground text-[11px]">{CATEGORY_LABEL[m.category] ?? m.category}</p>
          </div>
          <Input
            type="number"
            inputMode="numeric"
            min={0}
            aria-label={`${m.name_ko} 보유량`}
            value={values[m.id] ?? 0}
            onChange={(e) => set(m.id, Math.max(0, Math.floor(Number(e.target.value) || 0)))}
            className="h-8 w-28 text-right tabular-nums"
          />
        </li>
      ))}
    </ul>
  )
}
