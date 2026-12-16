import { ChevronDownIcon, ChevronRightIcon, DicesIcon, MonitorSmartphoneIcon, RefreshCwIcon, SwordsIcon, TriangleAlertIcon } from "lucide-react"
import Link from "next/link"

import { GlossaryText } from "@/components/glossary/glossary-text"
import { SourceBadge } from "@/components/guides/source-badge"
import { SectionTitle } from "@/components/section-title"
import { COMBAT_GUIDES, GACHA_CAUTION, GACHA_RULES, PLATFORM_FAQ, ROTATION_COST_NOTE, ROTATION_RULES } from "@/lib/content/beginner-guide"

/** `/guides` 입문 · FAQ 탭 — 전투 핵심, 파티 로테이션 공통 규칙, 가챠 규칙, 플랫폼·최적화 FAQ */
export function BeginnerGuidePanel() {
  return (
    <div className="space-y-6">
      <section aria-labelledby="combat-heading" className="space-y-3">
        <SectionTitle as="h2" id="combat-heading" className="flex items-center gap-2 text-base">
          <SwordsIcon className="text-primary size-4" />
          전투 핵심
        </SectionTitle>
        <ul className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {COMBAT_GUIDES.map((g) => (
            <li key={g.id} className="surface flex flex-col gap-2 rounded-xl p-4">
              <div className="flex items-start justify-between gap-2">
                <p className="font-semibold">
                  {g.title}
                  {g.termEn ? <span className="text-muted-foreground ml-1.5 text-xs font-normal">{g.termEn}</span> : null}
                </p>
                <SourceBadge source={g.source} url={g.url} />
              </div>
              <p className="text-sm leading-relaxed"><GlossaryText>{g.summary}</GlossaryText></p>
              {g.tips?.map((tip) => (
                <p key={tip} className="text-muted-foreground border-primary/40 border-l-2 pl-2 text-xs leading-relaxed">
                  <GlossaryText>{tip}</GlossaryText>
                </p>
              ))}
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="rotation-heading" className="space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <SectionTitle as="h2" id="rotation-heading" className="flex items-center gap-2 text-base">
            <RefreshCwIcon className="text-primary size-4" />
            파티 로테이션 공통 규칙
          </SectionTitle>
          <Link href="/parties" className="hover:bg-accent inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors">
            추천 파티 보기
            <ChevronRightIcon className="size-3.5" />
          </Link>
        </div>
        <ul className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {ROTATION_RULES.map((r) => (
            <li key={r.id} className="surface flex flex-col gap-2 rounded-xl p-4">
              <div className="flex items-start justify-between gap-2">
                <p className="font-semibold">{r.title}</p>
                <SourceBadge source={r.source} url={r.url} />
              </div>
              <p className="text-sm leading-relaxed"><GlossaryText>{r.summary}</GlossaryText></p>
            </li>
          ))}
        </ul>
        <p className="text-muted-foreground text-xs leading-relaxed">{ROTATION_COST_NOTE}</p>
      </section>

      <section aria-labelledby="gacha-heading" className="space-y-3">
        <SectionTitle as="h2" id="gacha-heading" className="flex items-center gap-2 text-base">
          <DicesIcon className="text-primary size-4" />
          뽑기(개막) 확률 · 보장 규칙
        </SectionTitle>
        <ul className="grid gap-3 md:grid-cols-2">
          {GACHA_RULES.map((r) => (
            <li key={r.id} className="surface flex flex-col gap-2 rounded-xl p-4">
              <div className="flex items-start justify-between gap-2">
                <p className="font-semibold">{r.title}</p>
                <SourceBadge source={r.source} url={r.url} />
              </div>
              <p className="text-sm leading-relaxed"><GlossaryText>{r.detail}</GlossaryText></p>
            </li>
          ))}
        </ul>
        <p role="note" className="flex gap-2 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-xs leading-relaxed text-amber-800 dark:text-amber-200">
          <TriangleAlertIcon aria-hidden className="mt-0.5 size-4 shrink-0" />
          {GACHA_CAUTION}
        </p>
      </section>

      <section aria-labelledby="platform-heading" className="space-y-3">
        <SectionTitle as="h2" id="platform-heading" className="flex items-center gap-2 text-base">
          <MonitorSmartphoneIcon className="text-primary size-4" />
          플랫폼 · 최적화 FAQ
        </SectionTitle>
        <ul className="surface divide-y rounded-xl">
          {PLATFORM_FAQ.map((f) => (
            <li key={f.id}>
              <details className="group px-4 py-3">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-2 font-medium [&::-webkit-details-marker]:hidden">
                  <span>Q. {f.question}</span>
                  <ChevronDownIcon aria-hidden className="text-muted-foreground size-4 shrink-0 transition-transform group-open:rotate-180" />
                </summary>
                <div className="mt-2 space-y-2">
                  <p className="text-muted-foreground text-sm leading-relaxed"><GlossaryText>{f.answer}</GlossaryText></p>
                  <SourceBadge source={f.source} url={f.url} />
                </div>
              </details>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
