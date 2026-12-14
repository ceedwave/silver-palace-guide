import { PARTY_TIERS, elementLabel } from "@/lib/constants/game"
import { parseMembers } from "@/lib/data/parse"
import { getParties, getPartyDetail } from "@/lib/data/queries"
import { OG_SIZE, renderOgCard } from "@/lib/og/render"

export const alt = "추천 파티"
export const size = OG_SIZE
export const contentType = "image/png"

export async function generateStaticParams() {
  const { parties } = await getParties()
  return parties.map((p) => ({ slug: p.slug }))
}

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const d = await getPartyDetail(slug)
  if (!d) return renderOgCard({ title: "추천 파티", subtitle: "실버 팰리스 비공식 가이드북" })
  const names = parseMembers(d.party.members)
    .map((m) => d.characters.find((c) => c.id === m.characterId)?.name_ko)
    .filter(Boolean)
    .join(" · ")
  return renderOgCard({
    title: d.party.title,
    subtitle: names,
    element: d.party.main_element,
    initial: "4",
    chips: [PARTY_TIERS.find((t) => t.key === d.party.tier_type)?.label ?? "", d.party.main_element ? elementLabel(d.party.main_element) : "", ...d.party.tags.slice(0, 2)].filter(Boolean).filter((c, i, a) => a.indexOf(c) === i),
  })
}
