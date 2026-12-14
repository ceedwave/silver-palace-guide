import type { Metadata } from "next"

import { ElementBadge } from "@/components/element-badge"
import { GlossaryText } from "@/components/glossary/glossary-text"
import { PageHeader } from "@/components/layout/page-header"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { getGear, getGlossary } from "@/lib/data/queries"

export const metadata: Metadata = {
  title: "장비 · 계시 · 촉매",
  description: "장비 4세트 효과, 계시 코어 패시브, 촉매 코스트와 용어사전.",
}

export default async function GuidesPage() {
  const [{ sets, epiphanies, catalysts }, terms] = await Promise.all([getGear(), getGlossary()])
  const card = "bg-card space-y-1.5 rounded-xl border p-4"

  return (
    <>
      <PageHeader title="장비 · 계시 · 촉매" description="세트 효과, 계시 패시브, 촉매 코스트와 고유 용어 설명" />
      <Tabs defaultValue="sets" className="gap-4">
        <TabsList className="h-auto w-full flex-wrap justify-start">
          <TabsTrigger value="sets">장비 4세트</TabsTrigger>
          <TabsTrigger value="epiphanies">계시</TabsTrigger>
          <TabsTrigger value="catalysts">촉매</TabsTrigger>
          <TabsTrigger value="terms">용어사전</TabsTrigger>
        </TabsList>

        <TabsContent value="sets">
          <ul className="grid gap-3 md:grid-cols-2">
            {sets.map((s) => (
              <li key={s.id} className={card}>
                <p className="font-semibold">{s.name_ko}</p>
                {s.set_bonus_2pc ? <p className="text-muted-foreground text-xs">2세트: {s.set_bonus_2pc}</p> : null}
                <p className="text-sm leading-relaxed">4세트: <GlossaryText>{s.set_bonus_4pc}</GlossaryText></p>
                {s.farm_location ? <p className="text-muted-foreground text-xs">파밍: {s.farm_location}</p> : null}
              </li>
            ))}
          </ul>
        </TabsContent>

        <TabsContent value="epiphanies">
          <ul className="grid gap-3 md:grid-cols-2">
            {epiphanies.map((e) => (
              <li key={e.id} className={card}>
                <p className="font-semibold">{e.name_ko}</p>
                <p className="text-sm leading-relaxed"><GlossaryText>{e.unique_passive}</GlossaryText></p>
                {e.recommended_subs.length ? <p className="text-muted-foreground text-xs">추천 추가 옵션: {e.recommended_subs.join(" · ")}</p> : null}
                {e.obtain_source ? <p className="text-muted-foreground text-xs">획득: {e.obtain_source}</p> : null}
              </li>
            ))}
          </ul>
        </TabsContent>

        <TabsContent value="catalysts">
          <ul className="grid gap-3 md:grid-cols-2">
            {catalysts.map((c) => (
              <li key={c.id} className={card}>
                <div className="flex flex-wrap items-center gap-1.5">
                  <Badge className="tabular-nums">{c.cost}코스트</Badge>
                  {c.element ? <ElementBadge element={c.element} /> : null}
                  <span className="font-semibold">{c.name_ko}</span>
                </div>
                <p className="text-sm leading-relaxed"><GlossaryText>{c.effect_desc}</GlossaryText></p>
                {c.synergy_tags.length ? <p className="text-muted-foreground text-xs">{c.synergy_tags.map((t) => `#${t}`).join(" ")}</p> : null}
              </li>
            ))}
          </ul>
        </TabsContent>

        <TabsContent value="terms">
          <dl className="grid gap-3 md:grid-cols-2">
            {terms.map((t) => (
              <div key={t.id} id={`term-${encodeURIComponent(t.term_ko)}`} className={`${card} scroll-mt-20 target:ring-2 target:ring-primary`}>
                <dt className="font-semibold">{t.term_ko}{t.term_en ? <span className="text-muted-foreground ml-1.5 text-xs font-normal">{t.term_en}</span> : null}</dt>
                <dd className="text-muted-foreground text-sm leading-relaxed">{t.detail_desc ?? t.short_desc}</dd>
              </div>
            ))}
          </dl>
        </TabsContent>
      </Tabs>
    </>
  )
}
