import type { Metadata } from "next"

import { ElementBadge } from "@/components/element-badge"
import { GlossaryText } from "@/components/glossary/glossary-text"
import { BeginnerGuidePanel } from "@/components/guides/beginner-guide-panel"
import { EventsRoadmapPanel } from "@/components/guides/events-roadmap-panel"
import { GuideTabs } from "@/components/guides/guide-tabs"
import { PageHeader } from "@/components/layout/page-header"
import { Badge } from "@/components/ui/badge"
import { getGear, getGlossary } from "@/lib/data/queries"

export const metadata: Metadata = {
  title: "가이드 · 장비",
  description: "입문·FAQ, 진행 중 이벤트와 1.0~1.1 버전 로드맵, 장비 4세트 효과, 계시 코어 패시브, 촉매 코스트와 용어사전.",
}

export default async function GuidesPage() {
  const [{ sets, epiphanies, catalysts }, terms] = await Promise.all([getGear(), getGlossary()])
  const card = "bg-card space-y-1.5 rounded-xl border p-4"

  return (
    <>
      <PageHeader title="가이드 · 장비" description="입문 FAQ, 이벤트·버전 로드맵, 세트 효과, 계시 패시브, 촉매 코스트와 고유 용어 설명" />
      <GuideTabs
        defaultValue="beginner"
        tabs={[
          { value: "beginner", label: "입문 · FAQ", content: <BeginnerGuidePanel /> },
          { value: "events", label: "이벤트 · 로드맵", content: <EventsRoadmapPanel /> },
          {
            value: "sets",
            label: "장비 4세트",
            content: (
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
            ),
          },
          {
            value: "epiphanies",
            label: "계시",
            content: (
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
            ),
          },
          {
            value: "catalysts",
            label: "촉매",
            content: (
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
            ),
          },
          {
            value: "terms",
            label: "용어사전",
            content: (
              <dl className="grid gap-3 md:grid-cols-2">
                {terms.map((t) => (
                  <div key={t.id} id={`term-${encodeURIComponent(t.term_ko)}`} className={`${card} scroll-mt-20 target:ring-2 target:ring-primary`}>
                    <dt className="font-semibold">{t.term_ko}{t.term_en ? <span className="text-muted-foreground ml-1.5 text-xs font-normal">{t.term_en}</span> : null}</dt>
                    <dd className="text-muted-foreground text-sm leading-relaxed">{t.detail_desc ?? t.short_desc}</dd>
                  </div>
                ))}
              </dl>
            ),
          },
        ]}
      />
    </>
  )
}
