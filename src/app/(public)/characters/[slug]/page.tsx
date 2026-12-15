import type { Metadata } from "next"
import { notFound } from "next/navigation"

import { CharacterTabs } from "@/components/character/character-tabs"
import { ElementBadge } from "@/components/element-badge"
import { ReportDialog } from "@/components/report/report-dialog"
import { RoleBadge } from "@/components/role-badge"
import { Badge } from "@/components/ui/badge"
import { EntityArt } from "@/components/visual/entity-art"
import { identityLabel } from "@/lib/constants/game"
import { getCharacterDetail, getCharacters } from "@/lib/data/queries"

export async function generateStaticParams() {
  const list = await getCharacters()
  return list.map((c) => ({ slug: c.slug }))
}

export async function generateMetadata({ params }: PageProps<"/characters/[slug]">): Promise<Metadata> {
  const { slug } = await params
  const d = await getCharacterDetail(slug)
  if (!d) return { title: "캐릭터를 찾을 수 없음" }
  const c = d.character
  const title = `${c.name_ko} 공략`
  const description = c.summary ?? `${c.name_ko} 스킬·동기 카드·장비·육성 재화·추천 파티 정리`
  return { title, description, openGraph: { title, description, type: "article" }, twitter: { card: "summary_large_image", title, description } }
}

export default async function CharacterDetailPage({ params }: PageProps<"/characters/[slug]">) {
  const { slug } = await params
  const d = await getCharacterDetail(slug)
  if (!d) notFound()
  const c = d.character

  return (
    <article className="space-y-6">
      <header
        className="bg-card relative overflow-hidden rounded-2xl border shadow-xs"
        style={{
          backgroundImage: `radial-gradient(65% 110% at 92% 100%, color-mix(in oklab, var(--element-${c.element}-bg) 75%, transparent), transparent 72%)`,
        }}
      >
        <div className="flex flex-col-reverse md:flex-row md:items-stretch">
          <div className="min-w-0 flex-1 space-y-3 p-5 md:p-7">
            <div className="flex flex-wrap items-center gap-1.5">
              <ElementBadge element={c.element} />
              <RoleBadge role={c.role} />
              <Badge variant="secondary">{identityLabel(c.identity)}</Badge>
              <Badge
                className={
                  c.rarity === 5
                    ? "border-transparent bg-amber-500 text-white tabular-nums"
                    : "border-transparent bg-indigo-500 text-white tabular-nums"
                }
              >
                ★{c.rarity}
              </Badge>
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight md:text-3xl">{c.name_ko}</h1>
              {c.name_en ? <p className="text-muted-foreground mt-0.5 text-sm">{c.name_en}</p> : null}
            </div>
            {c.summary ? <p className="max-w-2xl text-sm leading-relaxed">{c.summary}</p> : null}
            {c.aliases.length ? <p className="text-muted-foreground text-xs">별칭: {c.aliases.join(", ")}</p> : null}
          </div>

          <div className="relative h-56 w-full shrink-0 md:h-auto md:w-72 lg:w-80">
            <EntityArt
              name={c.name_ko}
              src={c.splash_url ?? c.avatar_url}
              element={c.element}
              identity={c.identity}
              role={c.role}
              rarity={c.rarity}
              fit={c.splash_url ? "contain" : "cover"}
              hideOverlayBadges
              className="aspect-auto h-full w-full rounded-none bg-transparent"
            />
          </div>
        </div>
      </header>

      <CharacterTabs d={d} />

      <footer className="text-muted-foreground flex flex-wrap items-center justify-between gap-3 border-t pt-4 text-xs tabular-nums">
        <span>기준 패치 v{c.patch_version} · 최종 수정 {new Date(c.updated_at).toLocaleDateString("ko-KR", { timeZone: "Asia/Seoul" })}</span>
        <ReportDialog entityType="character" entityId={c.id} entityName={c.name_ko} />
      </footer>
    </article>
  )
}
