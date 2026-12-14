import { identityLabel, elementLabel, roleLabel } from "@/lib/constants/game"
import { getCharacterDetail, getCharacters } from "@/lib/data/queries"
import { OG_SIZE, renderOgCard } from "@/lib/og/render"

export const alt = "캐릭터 공략"
export const size = OG_SIZE
export const contentType = "image/png"

export async function generateStaticParams() {
  const list = await getCharacters()
  return list.map((c) => ({ slug: c.slug }))
}

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const d = await getCharacterDetail(slug)
  if (!d) return renderOgCard({ title: "캐릭터 도감", subtitle: "실버 팰리스 비공식 가이드북" })
  const c = d.character
  return renderOgCard({
    title: c.name_ko,
    subtitle: c.summary?.slice(0, 80) ?? c.name_en,
    element: c.element,
    chips: [elementLabel(c.element), roleLabel(c.role), identityLabel(c.identity), `★${c.rarity}`],
  })
}
