import Link from "next/link"
import { TriangleAlertIcon } from "lucide-react"

import { GlossaryText } from "@/components/glossary/glossary-text"
import { PartyCard } from "@/components/party/party-card"
import { Badge } from "@/components/ui/badge"
import { Bar } from "@/components/ui/progress-bar"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { EntityArt } from "@/components/visual/entity-art"
import { MOTIVE_REC_TIERS, identityLabel } from "@/lib/constants/game"
import { parseBaseStats, parseConstellations, parseMembers, parseSkills, parseSynergy } from "@/lib/data/parse"
import type { getCharacterDetail } from "@/lib/data/queries"

type Detail = NonNullable<Awaited<ReturnType<typeof getCharacterDetail>>>

const USAGE_LABEL: Record<string, string> = {
  ascension: "돌파",
  skill_basic: "기본 공격 스킬",
  skill_active: "전투 스킬",
  skill_ult: "필살기",
  skill_passive: "패시브",
}
const USAGE_ORDER = Object.keys(USAGE_LABEL)
const RATING_TONE: Record<string, string> = {
  최상: "bg-violet-100 text-violet-800 dark:bg-violet-950 dark:text-violet-200",
  높음: "bg-indigo-100 text-indigo-800 dark:bg-indigo-950 dark:text-indigo-200",
}
const fmt = (n: number) => n.toLocaleString("ko-KR")

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="bg-card space-y-3 rounded-xl border p-4">
      <h3 className="text-sm font-semibold">{title}</h3>
      {children}
    </section>
  )
}

const Empty = ({ children }: { children: React.ReactNode }) => (
  <p className="text-muted-foreground bg-card rounded-xl border border-dashed py-10 text-center text-sm">{children}</p>
)

export function CharacterTabs({ d }: { d: Detail }) {
  const c = d.character
  const skills = parseSkills(c.skills)
  const synergy = parseSynergy(c.synergy_guide)
  const constellations = parseConstellations(c.constellations)
  const stats = parseBaseStats(c.base_stats)

  // ⑤ 파티: 메인 포함 + 대체 가능
  const rosterMap = new Map(d.roster.map((r) => [r.id, r]))
  const partyRows = d.parties
    .map((p) => {
      const members = parseMembers(p.members)
      const main = members.some((m) => m.characterId === c.id)
      const alt = !main && members.some((m) => m.altIds.includes(c.id))
      return { p, main, alt }
    })
    .filter((x) => x.main || x.alt)
    .sort((a, b) => Number(b.main) - Number(a.main))

  // ④ 재화
  const groups = USAGE_ORDER.map((usage) => {
    const rows = d.materialRows.filter((r) => r.usage_type === usage)
    const stages = [...new Set(rows.map((r) => r.stage_level))].sort((a, b) => a - b)
    return { usage, stages: stages.map((s) => ({ stage: s, items: rows.filter((r) => r.stage_level === s) })) }
  }).filter((g) => g.stages.length)
  const totals = new Map<string, { name: string; category: string; farm: string | null; qty: number }>()
  for (const r of d.materialRows) {
    const key = r.material_id
    const t = totals.get(key) ?? { name: r.material?.name_ko ?? "알 수 없음", category: r.material?.category ?? "", farm: r.material?.farm_location ?? null, qty: 0 }
    t.qty += r.quantity
    totals.set(key, t)
  }

  return (
    <Tabs defaultValue="overview" className="gap-4">
      <TabsList className="h-auto w-full flex-wrap justify-start">
        <TabsTrigger value="overview">개요·스킬</TabsTrigger>
        <TabsTrigger value="motive">동기 카드</TabsTrigger>
        <TabsTrigger value="gear">장비·계시</TabsTrigger>
        <TabsTrigger value="materials">육성 재화</TabsTrigger>
        <TabsTrigger value="parties">추천 파티</TabsTrigger>
      </TabsList>

      {/* ① 개요 · 스킬/시너지 · 돌파 */}
      <TabsContent value="overview" className="space-y-4">
        {c.pull_priority_tip ? (
          <div className="bg-accent text-accent-foreground rounded-xl p-4 text-sm">
            <p className="text-xs font-semibold opacity-80">뽑기 우선순위</p>
            <p className="mt-1 leading-relaxed"><GlossaryText>{c.pull_priority_tip}</GlossaryText></p>
          </div>
        ) : null}
        {stats.length ? (
          <Section title="기본 정보">
            <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {stats.map(([k, v]) => (
                <div key={k}><dt className="text-muted-foreground text-xs uppercase">{k}</dt><dd className="font-semibold tabular-nums">{v}</dd></div>
              ))}
              {c.combat_style ? <div><dt className="text-muted-foreground text-xs">전투 스타일</dt><dd className="font-semibold">{c.combat_style}</dd></div> : null}
            </dl>
          </Section>
        ) : null}
        <Section title="스킬">
          {skills.length === 0 ? <p className="text-muted-foreground text-sm">등록된 스킬 정보가 없습니다.</p> : (
            <ul className="divide-y">
              {skills.map((s) => (
                <li key={s.key} className="space-y-1 py-3 first:pt-0 last:pb-0">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold">{s.name}</span>
                    {s.type ? <Badge variant="outline">{s.type}</Badge> : null}
                    {s.priority ? <Badge variant="secondary" className="tabular-nums">육성 {s.priority}순위</Badge> : null}
                  </div>
                  {s.desc ? <p className="text-muted-foreground text-sm leading-relaxed"><GlossaryText>{s.desc}</GlossaryText></p> : null}
                </li>
              ))}
            </ul>
          )}
        </Section>
        <Section title="시너지 · 전투 팁">
          {(synergy.quickSwap || synergy.reactorCombo || synergy.execution || synergy.trigger) ? (
            <dl className="space-y-3 text-sm">
              {[["퀵스왑 (전술 습격) 팁", synergy.quickSwap], ["리액터 공명", synergy.reactorCombo], ["처형 · 그로기 팁", synergy.execution], ["발동 조건", synergy.trigger]].map(([label, text]) =>
                text ? (
                  <div key={label}><dt className="text-primary text-xs font-semibold">{label}</dt><dd className="mt-0.5 leading-relaxed"><GlossaryText>{text}</GlossaryText></dd></div>
                ) : null,
              )}
            </dl>
          ) : <p className="text-muted-foreground text-sm">등록된 시너지 정보가 없습니다.</p>}
        </Section>
        <Section title="돌파 효율표">
          {constellations.length === 0 ? <p className="text-muted-foreground text-sm">등록된 돌파 정보가 없습니다.</p> : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead><tr className="text-muted-foreground border-b text-left text-xs"><th className="py-2 pr-3 font-medium">단계</th><th className="py-2 pr-3 font-medium">가치</th><th className="py-2 font-medium">설명</th></tr></thead>
                <tbody className="divide-y">
                  {constellations.map((k) => (
                    <tr key={k.rank} className="align-top">
                      <td className="py-2 pr-3 font-medium whitespace-nowrap">{k.name}</td>
                      <td className="py-2 pr-3">{k.rating ? <Badge variant="secondary" className={RATING_TONE[k.rating]}>{k.rating}</Badge> : "-"}</td>
                      <td className="text-muted-foreground py-2 leading-relaxed"><GlossaryText>{k.effect ?? k.comment}</GlossaryText></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Section>
      </TabsContent>

      {/* ② 동기 카드 */}
      <TabsContent value="motive" className="space-y-4">
        {c.pull_priority_tip ? (
          <div className="bg-accent text-accent-foreground rounded-xl p-4 text-sm leading-relaxed">
            <p className="text-xs font-semibold opacity-80">뽑기 우선순위 팁</p>
            <p className="mt-1"><GlossaryText>{c.pull_priority_tip}</GlossaryText></p>
          </div>
        ) : null}
        {d.motiveRecs.length === 0 ? <Empty>추천 동기 카드가 아직 등록되지 않았습니다.</Empty> : (
          <ul className="space-y-3">
            {d.motiveRecs.map((r) => {
              const m = r.motive
              const mismatch = m && m.identity !== c.identity
              return (
                <li key={r.id} className="bg-card flex gap-3 rounded-xl border p-3">
                  <div className="w-20 shrink-0 sm:w-28">
                    <EntityArt name={m?.name_ko ?? "?"} src={m?.icon_url} identity={m?.identity} rarity={m?.rarity} kind="motive" hideOverlayBadges className="aspect-[16/10]" />
                  </div>
                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge variant={r.rec_tier === "signature" ? "default" : "secondary"}>{MOTIVE_REC_TIERS[r.rec_tier]}</Badge>
                      {m ? <Badge variant="outline">{identityLabel(m.identity)}</Badge> : null}
                      <span className="font-semibold">{m?.name_ko ?? "삭제된 카드"}</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <Bar value={r.efficiency_pct} max={100} label={`${m?.name_ko ?? ""} 효율`} />
                      <span className="w-14 shrink-0 text-right text-sm font-bold tabular-nums">{r.efficiency_pct}%</span>
                    </div>
                    {mismatch ? (
                      <p className="flex items-start gap-1.5 rounded-lg bg-amber-50 p-2 text-xs text-amber-800 dark:bg-amber-950/60 dark:text-amber-200">
                        <TriangleAlertIcon className="mt-0.5 size-3.5 shrink-0" />
                        신분 불일치 — 이 캐릭터는 {identityLabel(c.identity)}, 카드는 {identityLabel(m.identity)} 신분이라 고유 패시브가 발동하지 않습니다.
                      </p>
                    ) : null}
                    {r.refinement_note ? <p className="text-muted-foreground text-xs">{r.refinement_note}</p> : null}
                    {r.comment ? <p className="text-sm leading-relaxed"><GlossaryText>{r.comment}</GlossaryText></p> : null}
                    {m?.passive_desc ? <p className="text-muted-foreground text-xs leading-relaxed"><span className="font-semibold">{m.passive_name}</span> · <GlossaryText>{m.passive_desc}</GlossaryText></p> : null}
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </TabsContent>

      {/* ③ 장비 · 계시 · 스탯 */}
      <TabsContent value="gear" className="space-y-4">
        {d.equipmentRecs.length === 0 ? <Empty>추천 장비·계시가 아직 등록되지 않았습니다.</Empty> : d.equipmentRecs.map((r) => (
          <Section key={r.id} title={r.set?.name_ko ?? "추천 세팅"}>
            <div className="grid gap-4 md:grid-cols-2">
              {r.set ? (
                <div className="space-y-1">
                  <p className="text-primary text-xs font-semibold">장비 4세트</p>
                  {r.set.set_bonus_2pc ? <p className="text-muted-foreground text-xs">2세트: {r.set.set_bonus_2pc}</p> : null}
                  <p className="text-sm leading-relaxed">4세트: <GlossaryText>{r.set.set_bonus_4pc}</GlossaryText></p>
                  {r.set.farm_location ? <p className="text-muted-foreground text-xs">파밍: {r.set.farm_location}</p> : null}
                </div>
              ) : null}
              {r.epiphany ? (
                <div className="space-y-1">
                  <p className="text-primary text-xs font-semibold">계시 · {r.epiphany.name_ko}</p>
                  <p className="text-sm leading-relaxed"><GlossaryText>{r.epiphany.unique_passive}</GlossaryText></p>
                  {r.epiphany.recommended_subs.length ? <p className="text-muted-foreground text-xs">추가 옵션: {r.epiphany.recommended_subs.join(" · ")}</p> : null}
                </div>
              ) : null}
            </div>
            {r.priority_stats.length ? (
              <div>
                <p className="text-muted-foreground mb-1.5 text-xs font-semibold">추천 우선 스탯</p>
                <ol className="flex flex-wrap gap-1.5">
                  {r.priority_stats.map((s, i) => (
                    <li key={s}><Badge variant="secondary" className="gap-1.5"><span className="text-primary tabular-nums">{i + 1}</span>{s}</Badge></li>
                  ))}
                </ol>
              </div>
            ) : null}
            {r.comment ? <p className="text-muted-foreground text-sm leading-relaxed"><GlossaryText>{r.comment}</GlossaryText></p> : null}
          </Section>
        ))}
      </TabsContent>

      {/* ④ 육성 재화 */}
      <TabsContent value="materials" className="space-y-4">
        {groups.length === 0 ? <Empty>육성 재화 정보가 아직 등록되지 않았습니다.</Empty> : (
          <>
            {groups.map((g) => (
              <Section key={g.usage} title={USAGE_LABEL[g.usage]}>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <tbody className="divide-y">
                      {g.stages.map((s) => (
                        <tr key={s.stage} className="align-top">
                          <th scope="row" className="text-muted-foreground w-16 py-2 pr-3 text-left font-medium whitespace-nowrap tabular-nums">
                            {g.usage === "ascension" ? `${s.stage}단계` : `Lv.${s.stage}`}
                          </th>
                          <td className="py-2">
                            <ul className="flex flex-wrap gap-x-4 gap-y-1">
                              {s.items.map((it) => (
                                <li key={it.id}>{it.material?.name_ko ?? "?"} <span className="font-semibold tabular-nums">×{fmt(it.quantity)}</span></li>
                              ))}
                            </ul>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </Section>
            ))}
            <Section title="총합 (전 구간)">
              <ul className="grid gap-2 sm:grid-cols-2">
                {[...totals.values()].sort((a, b) => a.category.localeCompare(b.category) || b.qty - a.qty).map((t) => (
                  <li key={t.name} className="bg-background flex items-center justify-between gap-3 rounded-lg border px-3 py-2 text-sm">
                    <span className="min-w-0"><span className="block truncate">{t.name}</span>{t.farm ? <span className="text-muted-foreground block truncate text-[11px]">{t.farm}</span> : null}</span>
                    <span className="font-bold tabular-nums">{fmt(t.qty)}</span>
                  </li>
                ))}
              </ul>
            </Section>
          </>
        )}
      </TabsContent>

      {/* ⑤ 추천 파티 (메인 + 대체 가능) */}
      <TabsContent value="parties">
        {partyRows.length === 0 ? <Empty>이 캐릭터가 포함된 추천 파티가 아직 없습니다.</Empty> : (
          <ul className="grid gap-4 md:grid-cols-2">
            {partyRows.map(({ p, alt }) => (
              <li key={p.id} className="h-full">
                <PartyCard
                  party={p}
                  characters={rosterMap}
                  extra={alt ? <Badge className="bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-200" variant="secondary">대체 가능</Badge> : null}
                />
              </li>
            ))}
          </ul>
        )}
        <p className="text-muted-foreground mt-3 text-xs">
          <Link href="/parties" className="hover:text-primary underline underline-offset-2">전체 추천 파티 보기</Link>
        </p>
      </TabsContent>
    </Tabs>
  )
}
