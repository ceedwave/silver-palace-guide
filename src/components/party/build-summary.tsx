import { ElementBadge } from "@/components/element-badge"
import { Badge } from "@/components/ui/badge"
import { Bar } from "@/components/ui/progress-bar"
import { EntityArt } from "@/components/visual/entity-art"
import { aggregateSynergy } from "@/lib/builder/party"
import { CATALYST_MAX_PER_SLOT, CATALYST_MAX_TOTAL_COST } from "@/lib/constants/game"
import { evaluateCatalystPlan } from "@/lib/validators/catalyst"
import type { CatalystRow, CharacterRow } from "@/types/database"

type Char = Pick<CharacterRow, "id" | "name_ko" | "element" | "role" | "identity" | "rarity" | "avatar_url">

export type SummarySlot = { slot: number; character: Char | null; catalystIds: string[] }

/** 4인 편성 · 촉매 14코스트 게이지 · 활성 시너지 요약 (서버/클라이언트 공용, 훅 없음) */
export function BuildSummary({ slots, catalysts }: { slots: SummarySlot[]; catalysts: CatalystRow[] }) {
  const byId = new Map(catalysts.map((c) => [c.id, c]))
  const ev = evaluateCatalystPlan({ slots: slots.map((s) => ({ slot: s.slot, catalyst_ids: s.catalystIds })) }, new Map(catalysts.map((c) => [c.id, c.cost])))
  const synergy = aggregateSynergy(slots.map((s) => ({ catalystIds: s.catalystIds })), new Map(catalysts.map((c) => [c.id, c.synergy_tags])))
  const over = ev.totalCost > CATALYST_MAX_TOTAL_COST

  return (
    <div className="space-y-4">
      <div className="bg-card space-y-2 rounded-xl border p-4">
        <div className="flex items-baseline justify-between">
          <span className="text-sm font-semibold">촉매 코스트</span>
          <span className={over ? "text-lg font-bold text-rose-600 tabular-nums dark:text-rose-300" : "text-primary text-lg font-bold tabular-nums"}>
            {ev.totalCost} / {CATALYST_MAX_TOTAL_COST}
          </span>
        </div>
        <Bar value={Math.min(ev.totalCost, CATALYST_MAX_TOTAL_COST)} max={CATALYST_MAX_TOTAL_COST} label="촉매 코스트" barClassName={over ? "!bg-rose-500 !bg-none" : undefined} />
        {ev.errors.length ? (
          <ul className="space-y-0.5 text-xs text-rose-600 dark:text-rose-300" role="alert">
            {ev.errors.map((e) => <li key={e}>{e}</li>)}
          </ul>
        ) : null}
      </div>

      <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {slots.map((s) => (
          <li key={s.slot} className="bg-card space-y-2 rounded-xl border p-3">
            {s.character ? (
              <EntityArt name={s.character.name_ko} src={s.character.avatar_url} element={s.character.element} identity={s.character.identity} role={s.character.role} className="rounded-lg" />
            ) : (
              <EntityArt name="?" className="rounded-lg" />
            )}
            <p className="truncate text-sm font-semibold">{s.character?.name_ko ?? "비어 있음"}</p>
            {s.character ? <ElementBadge element={s.character.element} /> : null}
            <ul className="space-y-1 text-xs">
              {s.catalystIds.map((id, i) => {
                const c = byId.get(id)
                return (
                  <li key={`${id}-${i}`} className="flex items-center justify-between gap-1">
                    <span className="truncate">{c?.name_ko ?? "알 수 없음"}</span>
                    <span className="text-muted-foreground tabular-nums">{c?.cost ?? "?"}</span>
                  </li>
                )
              })}
              {s.catalystIds.length === 0 ? <li className="text-muted-foreground">촉매 없음</li> : null}
            </ul>
            <p className="text-muted-foreground text-[11px] tabular-nums">
              {s.catalystIds.length}/{CATALYST_MAX_PER_SLOT}개 · {ev.slotCosts[s.slot] ?? 0}코스트
            </p>
          </li>
        ))}
      </ul>

      <div className="space-y-1.5">
        <p className="text-sm font-semibold">활성 시너지</p>
        <div className="flex flex-wrap gap-1.5">
          {synergy.length === 0 ? <span className="text-muted-foreground text-xs">촉매를 장착하면 시너지 태그가 집계됩니다.</span> : null}
          {synergy.map((s) => (
            <Badge key={s.tag} variant={s.active ? "default" : "outline"} className="tabular-nums">
              {s.tag} ×{s.count}{s.active ? "" : " (비활성)"}
            </Badge>
          ))}
        </div>
        <p className="text-muted-foreground text-[11px]">같은 시너지 태그가 2개 이상 모이면 활성으로 표시합니다.</p>
      </div>
    </div>
  )
}
