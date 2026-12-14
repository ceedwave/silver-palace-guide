import { aggregateSynergy, SHARE_CODE_RE } from "@/lib/builder/party"
import { CATALYST_MAX_TOTAL_COST } from "@/lib/constants/game"
import { parseCatalystPlan, parseMembers } from "@/lib/data/parse"
import { getSharedBuild } from "@/lib/data/queries"
import { OG_SIZE, renderOgCard, renderPartyCard } from "@/lib/og/render"
import { evaluateCatalystPlan } from "@/lib/validators/catalyst"

export const alt = "공유된 파티 빌드"
export const size = OG_SIZE
export const contentType = "image/png"

export default async function Image({ params }: { params: Promise<{ shareCode: string }> }) {
  const { shareCode } = await params
  const d = SHARE_CODE_RE.test(shareCode) ? await getSharedBuild(shareCode) : null
  if (!d) return renderOgCard({ title: "파티 빌드", subtitle: "실버 팰리스 비공식 가이드북", initial: "4" })
  const members = parseMembers(d.build.members)
  const plan = parseCatalystPlan(d.build.catalyst_plan)
  const cat = new Map(d.catalysts.map((c) => [c.id, c]))
  const ev = evaluateCatalystPlan({ slots: plan.slots.map((s) => ({ slot: s.slot, catalyst_ids: s.catalystIds })) }, new Map(d.catalysts.map((c) => [c.id, c.cost])))
  return renderPartyCard({
    title: d.build.title,
    members: [1, 2, 3, 4].map((n) => {
      const c = d.characters.find((x) => x.id === members.find((m) => m.slot === n)?.characterId)
      const ids = plan.slots.find((s) => s.slot === n)?.catalystIds ?? []
      return { name: c?.name_ko ?? "비어 있음", element: c?.element ?? null, catalysts: ids.map((i) => cat.get(i)?.name_ko ?? "?"), cost: ev.slotCosts[n] ?? 0 }
    }),
    totalCost: ev.totalCost,
    maxCost: CATALYST_MAX_TOTAL_COST,
    synergy: aggregateSynergy(plan.slots.map((s) => ({ catalystIds: s.catalystIds })), new Map(d.catalysts.map((c) => [c.id, c.synergy_tags]))),
    ok: ev.ok,
  })
}
