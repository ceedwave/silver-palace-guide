import type { Metadata } from "next"
import { notFound } from "next/navigation"

import { CharacterTabs } from "@/components/character/character-tabs"
import { ElementBadge } from "@/components/element-badge"
import { ReportDialog } from "@/components/report/report-dialog"
import { RoleBadge } from "@/components/role-badge"
import { Badge } from "@/components/ui/badge"
import { EntityArt } from "@/components/visual/entity-art"
import { MetalTierBadge } from "@/components/tier-badge"
import { assetUrl } from "@/lib/assets"
import { identityLabel } from "@/lib/constants/game"
import { parseTier } from "@/lib/data/parse"
import { getCharacterDetail, getCharacters } from "@/lib/data/queries"
import { cn } from "@/lib/utils"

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

  const tier = parseTier(c.base_stats)
  const accent = `var(--element-${c.element}-accent)`
  const splash = c.splash_url ?? c.avatar_url
  const splashSrc = assetUrl(splash)

  return (
    <article className="space-y-6">
      <header className="surface relative isolate overflow-hidden rounded-2xl">
        {/* 리액터 속성 컬러 블러 앰비언트 */}
        <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
          <span className="absolute -top-24 right-[-10%] size-[28rem] rounded-full opacity-35 blur-3xl" style={{ backgroundColor: accent }} />
          <span className="absolute -bottom-32 left-[-12%] size-[22rem] rounded-full opacity-20 blur-3xl" style={{ backgroundColor: accent }} />
          {splashSrc ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={splashSrc} alt="" className="absolute inset-0 size-full scale-125 object-cover opacity-20 blur-2xl" />
          ) : null}
          <span className="from-card/40 to-card absolute inset-0 bg-gradient-to-b via-transparent" />
        </div>

        <div className="grid md:grid-cols-[minmax(0,1fr)_minmax(0,20rem)] md:items-stretch lg:grid-cols-[minmax(0,1fr)_24rem]">
          {/* 메타 패널 (모바일은 스플래시 아래) */}
          <div className="order-2 flex min-w-0 flex-col justify-end p-4 md:order-1 md:p-7">
            <div className="glass space-y-3 rounded-xl border p-4 shadow-[inset_0_1px_0_var(--surface-highlight)] md:p-5">
              <div>
                <div className="flex items-center gap-2">
                  {tier ? <MetalTierBadge tier={tier} className="px-2 py-1 text-xs" /> : null}
                  <h1 className="min-w-0 text-2xl font-bold tracking-tight md:text-3xl">{c.name_ko}</h1>
                </div>
                {c.name_en ? <p className="text-muted-foreground mt-0.5 text-sm">{c.name_en}</p> : null}
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <ElementBadge element={c.element} />
                <RoleBadge role={c.role} />
                <Badge variant="secondary">{identityLabel(c.identity)}</Badge>
                <Badge className={cn("border-transparent tabular-nums", c.rarity === 5 ? "metal-rarity-5" : "metal-rarity-4")}>★{c.rarity}</Badge>
              </div>
              {c.summary ? <p className="line-clamp-3 max-w-2xl text-sm leading-relaxed">{c.summary}</p> : null}
              {c.aliases.length ? <p className="text-muted-foreground text-xs">별칭: {c.aliases.join(", ")}</p> : null}
            </div>
          </div>

          {/* 전신 스플래시 쇼케이스 */}
          <div className="relative order-1 h-72 w-full md:order-2 md:h-auto md:min-h-80">
            <EntityArt
              name={c.name_ko}
              src={splash}
              element={c.element}
              identity={c.identity}
              role={c.role}
              rarity={c.rarity}
              fit={c.splash_url ? "contain" : "cover"}
              hideOverlayBadges
              imgClassName="drop-shadow-[0_18px_30px_rgba(0,0,0,0.35)]"
              className="aspect-auto h-full w-full rounded-none bg-transparent"
            />
            <span aria-hidden className="from-card/80 pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t to-transparent md:hidden" />
            <span
              aria-hidden
              className="absolute inset-x-[15%] bottom-0 h-0.5 rounded-full"
              style={{ backgroundColor: accent, boxShadow: `0 0 16px 2px ${accent}` }}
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
