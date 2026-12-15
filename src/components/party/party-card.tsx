import { ChevronRightIcon } from "lucide-react"
import Link from "next/link"

import { ElementBadge } from "@/components/element-badge"
import { RoleBadge } from "@/components/role-badge"
import { Badge } from "@/components/ui/badge"
import { EntityArt } from "@/components/visual/entity-art"
import { ROLE_ICON } from "@/components/visual/symbols"
import { CATALYST_MAX_TOTAL_COST, PARTY_TIERS, roleLabel } from "@/lib/constants/game"
import { parseCatalystPlan, parseMembers } from "@/lib/data/parse"
import type { CombatRole, PartyPresetRow } from "@/types/database"

type CharLite = {
  id: string
  name_ko: string
  element: Parameters<typeof EntityArt>[0]["element"]
  role: CombatRole
  identity: Parameters<typeof EntityArt>[0]["identity"]
  rarity: number
  avatar_url: string | null
}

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
  const plan = parseCatalystPlan(party.catalyst_plan)
  const totalCost = plan.totalCost

  return (
    <Link
      href={`/parties/${party.slug}`}
      className="group bg-card hover:border-primary/40 flex h-full flex-col justify-between gap-3.5 rounded-2xl border p-4 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md"
    >
      <div className="space-y-3">
        {/* 상단 메타: 티어 · 속성 · 촉매 코스트 · 이동 아이콘 */}
        <div className="flex items-start justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <TierBadge tier={party.tier_type} />
            {party.main_element ? <ElementBadge element={party.main_element} short /> : null}
            {typeof totalCost === "number" && totalCost > 0 ? (
              <Badge variant="outline" className="text-muted-foreground tabular-nums">
                촉매 {totalCost}/{CATALYST_MAX_TOTAL_COST}
              </Badge>
            ) : null}
            {extra}
          </div>
          <ChevronRightIcon className="text-muted-foreground group-hover:text-primary mt-0.5 size-4 shrink-0 transition-transform group-hover:translate-x-0.5" />
        </div>

        {/* 파티 제목 */}
        <p className="group-hover:text-primary text-base leading-snug font-bold tracking-tight transition-colors [text-wrap:balance]">
          {party.title}
        </p>

        {/* 반응형 4열 멤버 그리드 — 모바일(360px)~PC 어느 폭에서도 여백 없이 균등 정렬 */}
        <div className="grid grid-cols-4 gap-2 sm:gap-2.5">
          {members.map((m) => {
            const c = characters.get(m.characterId)
            const match = slotMatch?.find((x) => x.slot === m.slot)?.status
            const RoleIcon = c ? ROLE_ICON[c.role] : null
            return (
              <div key={m.slot} className="flex min-w-0 flex-col items-center gap-1.5 text-center">
                <div className="relative w-full overflow-hidden rounded-xl">
                  {c ? (
                    <EntityArt
                      name={c.name_ko}
                      src={c.avatar_url}
                      element={c.element}
                      identity={c.identity}
                      role={c.role}
                      rarity={c.rarity}
                      hideOverlayBadges
                      imgClassName="scale-[1.06] group-hover:scale-[1.11]"
                      className="aspect-[4/5] rounded-xl"
                    />
                  ) : (
                    <EntityArt name="?" hideOverlayBadges className="aspect-[4/5] rounded-xl" />
                  )}
                  {/* 좌하단 미니 포지션 아이콘 칩 (모바일에서도 얼굴을 가리지 않음) */}
                  {c && RoleIcon ? (
                    <span
                      title={roleLabel(c.role)}
                      className="absolute right-1 bottom-1 z-10 flex size-5 items-center justify-center rounded-full border backdrop-blur-md sm:hidden"
                      style={{
                        backgroundColor: `var(--role-${c.role}-bg)`,
                        color: `var(--role-${c.role}-fg)`,
                        borderColor: `var(--role-${c.role}-border)`,
                      }}
                    >
                      <RoleIcon className="size-3" />
                    </span>
                  ) : null}
                </div>
                <p className="w-full truncate text-[11px] font-semibold sm:text-xs">{c?.name_ko ?? "미상"}</p>
                {c ? <RoleBadge role={c.role} className="hidden px-1.5 py-0 text-[10px] sm:inline-flex" /> : null}
                {match === "alt" ? (
                  <span className="text-[10px] font-semibold text-sky-600 dark:text-sky-300">대체 가능</span>
                ) : null}
              </div>
            )
          })}
        </div>
      </div>

      {party.summary ? (
        <p className="text-muted-foreground border-t pt-2.5 line-clamp-2 text-xs leading-relaxed">{party.summary}</p>
      ) : null}
    </Link>
  )
}
