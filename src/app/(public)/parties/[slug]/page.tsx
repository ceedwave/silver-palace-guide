import { StarIcon } from "lucide-react"
import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"

import { ElementBadge } from "@/components/element-badge"
import { GlossaryText } from "@/components/glossary/glossary-text"
import { TierBadge } from "@/components/party/party-card"
import { RotationTimeline } from "@/components/party/rotation-timeline"
import { ReportDialog } from "@/components/report/report-dialog"
import { RoleBadge } from "@/components/role-badge"
import { Badge } from "@/components/ui/badge"
import { EntityArt } from "@/components/visual/entity-art"
import { CATALYST_MAX_PER_SLOT, CATALYST_MAX_TOTAL_COST } from "@/lib/constants/game"
import { parseCatalystPlan, parseMembers, parseRotation } from "@/lib/data/parse"
import { getParties, getPartyDetail } from "@/lib/data/queries"

export async function generateStaticParams() {
  const { parties } = await getParties()
  return parties.map((p) => ({ slug: p.slug }))
}

export async function generateMetadata({ params }: PageProps<"/parties/[slug]">): Promise<Metadata> {
  const { slug } = await params
  const d = await getPartyDetail(slug)
  if (!d) return { title: "파티를 찾을 수 없음" }
  const title = d.party.title
  const description = d.party.summary ?? `${d.party.title} — 4인 구성, 촉매 배치, 퀵스왑 로테이션`
  return { title, description, openGraph: { title, description, type: "article" }, twitter: { card: "summary_large_image", title, description } }
}

export default async function PartyDetailPage({ params }: PageProps<"/parties/[slug]">) {
  const { slug } = await params
  const d = await getPartyDetail(slug)
  if (!d) notFound()
  const { party } = d

  const chars = new Map(d.characters.map((c) => [c.id, c]))
  const cats = new Map(d.catalysts.map((c) => [c.id, c]))
  const members = parseMembers(party.members)
  const plan = parseCatalystPlan(party.catalyst_plan)
  const rotation = parseRotation(party.rotation_timeline)

  const slotCost = (ids: string[]) => ids.reduce((s, id) => s + (cats.get(id)?.cost ?? 0), 0)
  const computedTotal = plan.slots.reduce((s, x) => s + slotCost(x.catalystIds), 0)
  const over = computedTotal > CATALYST_MAX_TOTAL_COST

  return (
    <article className="space-y-6">
      <header className="space-y-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <TierBadge tier={party.tier_type} />
          {party.main_element ? <ElementBadge element={party.main_element} /> : null}
          {party.tags.map((t) => <Badge key={t} variant="outline">{t}</Badge>)}
        </div>
        <h1 className="text-2xl font-bold tracking-tight [text-wrap:balance]">{party.title}</h1>
        {party.summary ? <p className="text-muted-foreground text-sm leading-relaxed"><GlossaryText>{party.summary}</GlossaryText></p> : null}
      </header>

      <section aria-labelledby="slots" className="space-y-3">
        <h2 id="slots" className="text-sm font-semibold">4인 편성</h2>
        <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {members.map((m) => {
            const c = chars.get(m.characterId)
            const alts = m.altIds.map((id) => chars.get(id)).filter((x): x is NonNullable<typeof x> => !!x)
            return (
              <li key={m.slot} className="bg-card flex flex-col overflow-hidden rounded-2xl border shadow-xs">
                {c ? (
                  <Link href={`/characters/${c.slug}`} className="group block">
                    <div className="relative overflow-hidden">
                      <EntityArt
                        name={c.name_ko}
                        src={c.avatar_url}
                        element={c.element}
                        identity={c.identity}
                        role={c.role}
                        rarity={c.rarity}
                        hideOverlayBadges
                        imgClassName="scale-[1.06] group-hover:scale-[1.11]"
                        className="aspect-[4/5] rounded-none"
                      />
                      <span className="bg-background/85 text-foreground absolute top-2 left-2 z-10 rounded-full px-2 py-0.5 text-[10px] font-semibold tabular-nums shadow-xs backdrop-blur-md">
                        슬롯 {m.slot}
                      </span>
                      <span
                        className={
                          c.rarity === 5
                            ? "absolute top-2 right-2 z-10 inline-flex items-center gap-0.5 rounded-full bg-amber-500/90 px-2 py-0.5 text-[11px] leading-none font-bold text-white shadow-xs backdrop-blur-md"
                            : "absolute top-2 right-2 z-10 inline-flex items-center gap-0.5 rounded-full bg-indigo-500/85 px-2 py-0.5 text-[11px] leading-none font-bold text-white shadow-xs backdrop-blur-md"
                        }
                      >
                        {c.rarity}
                        <StarIcon className="size-2.5 fill-current" />
                      </span>
                      <ElementBadge element={c.element} short className="absolute bottom-2 left-2 z-10 px-2 py-0.5 text-[11px] shadow-xs backdrop-blur-md" />
                    </div>
                    <div className="space-y-1.5 p-3 pb-2">
                      <p className="group-hover:text-primary truncate text-sm font-bold transition-colors">{c.name_ko}</p>
                      <div className="flex flex-wrap gap-1">
                        <RoleBadge role={c.role} className="px-2 py-0 text-[11px]" />
                        {m.roleLabel ? <Badge variant="secondary" className="px-1.5 py-0 text-[11px]">{m.roleLabel}</Badge> : null}
                      </div>
                    </div>
                  </Link>
                ) : (
                  <p className="text-muted-foreground p-3 text-sm">삭제된 캐릭터</p>
                )}
                {alts.length || m.altNote ? (
                  <div className="mt-auto space-y-1.5 border-t px-3 py-2.5">
                    {alts.length ? (
                      <div>
                        <p className="text-muted-foreground mb-1 text-[11px] font-semibold">대체 가능</p>
                        <ul className="flex flex-wrap gap-1">
                          {alts.map((a) => (
                            <li key={a.id}><Link href={`/characters/${a.slug}`} className="bg-muted hover:bg-accent rounded-full px-2 py-0.5 text-xs">{a.name_ko}</Link></li>
                          ))}
                        </ul>
                      </div>
                    ) : null}
                    {m.altNote ? <p className="text-muted-foreground text-xs leading-relaxed"><GlossaryText>{m.altNote}</GlossaryText></p> : null}
                  </div>
                ) : null}
              </li>
            )
          })}
        </ul>
      </section>

      <section aria-labelledby="catalysts" className="bg-card space-y-3 rounded-xl border p-4">
        <div className="flex items-center justify-between">
          <h2 id="catalysts" className="text-sm font-semibold"><GlossaryText>촉매 14코스트 배치</GlossaryText></h2>
          <span className={over ? "text-destructive text-sm font-bold tabular-nums" : "text-primary text-sm font-bold tabular-nums"}>
            {computedTotal} / {CATALYST_MAX_TOTAL_COST}
          </span>
        </div>
        <div className="bg-muted h-2.5 overflow-hidden rounded-full" role="meter" aria-label="촉매 코스트" aria-valuenow={computedTotal} aria-valuemin={0} aria-valuemax={CATALYST_MAX_TOTAL_COST}>
          <div className={over ? "bg-destructive h-full" : "bg-brand-gradient h-full"} style={{ width: `${Math.min(100, (computedTotal / CATALYST_MAX_TOTAL_COST) * 100)}%` }} />
        </div>
        {over ? <p className="text-destructive text-xs">코스트 상한({CATALYST_MAX_TOTAL_COST})을 초과한 구성입니다. 제보해 주세요.</p> : null}
        {plan.slots.length === 0 ? <p className="text-muted-foreground text-sm">등록된 촉매 배치가 없습니다.</p> : (
          <ul className="grid gap-3 md:grid-cols-2">
            {plan.slots.map((s) => {
              const m = members.find((x) => x.slot === s.slot)
              const c = m ? chars.get(m.characterId) : undefined
              return (
                <li key={s.slot} className="bg-background space-y-1.5 rounded-lg border p-3">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-semibold">슬롯 {s.slot}{c ? ` · ${c.name_ko}` : ""}</span>
                    <span className="text-muted-foreground text-xs tabular-nums">{slotCost(s.catalystIds)}코 · {s.catalystIds.length}/{CATALYST_MAX_PER_SLOT}개</span>
                  </div>
                  {s.catalystIds.length === 0 ? <p className="text-muted-foreground text-xs">장착 없음</p> : (
                    <ul className="space-y-1">
                      {s.catalystIds.map((id, i) => {
                        const k = cats.get(id)
                        return (
                          <li key={`${id}-${i}`} className="flex items-start gap-2 text-xs">
                            <Badge variant="secondary" className="tabular-nums">{k?.cost ?? "?"}코</Badge>
                            <span><span className="font-medium">{k?.name_ko ?? "삭제된 촉매"}</span>{k?.effect_desc ? <span className="text-muted-foreground"> — {k.effect_desc}</span> : null}</span>
                          </li>
                        )
                      })}
                    </ul>
                  )}
                </li>
              )
            })}
          </ul>
        )}
      </section>

      <section aria-labelledby="rotation" className="space-y-3">
        <h2 id="rotation" className="text-sm font-semibold"><GlossaryText>퀵스왑 로테이션</GlossaryText></h2>
        <RotationTimeline steps={rotation} characters={chars} />
      </section>

      {party.pros.length || party.cons.length ? (
        <section className="grid gap-3 md:grid-cols-2" aria-label="장단점">
          {[{ t: "장점", list: party.pros, cls: "text-emerald-700 dark:text-emerald-300", mark: "+" }, { t: "단점", list: party.cons, cls: "text-rose-700 dark:text-rose-300", mark: "−" }].map((b) => (
            <div key={b.t} className="bg-card space-y-2 rounded-xl border p-4">
              <h2 className={`text-sm font-semibold ${b.cls}`}>{b.t}</h2>
              {b.list.length === 0 ? <p className="text-muted-foreground text-sm">없음</p> : (
                <ul className="space-y-1.5 text-sm leading-relaxed">
                  {b.list.map((x) => <li key={x} className="flex gap-2"><span className={`${b.cls} font-bold`}>{b.mark}</span><span><GlossaryText>{x}</GlossaryText></span></li>)}
                </ul>
              )}
            </div>
          ))}
        </section>
      ) : null}

      <footer className="text-muted-foreground flex flex-wrap items-center justify-between gap-3 border-t pt-4 text-xs tabular-nums">
        <span>기준 패치 v{party.patch_version} · 최종 수정 {new Date(party.updated_at).toLocaleDateString("ko-KR", { timeZone: "Asia/Seoul" })}</span>
        <ReportDialog entityType="party" entityId={party.id} entityName={party.title} />
      </footer>
    </article>
  )
}
