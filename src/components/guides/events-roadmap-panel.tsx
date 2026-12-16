import { BrainCircuitIcon, CalendarRangeIcon, ExternalLinkIcon, GiftIcon, LinkIcon, TriangleAlertIcon, WrenchIcon } from "lucide-react"

import { SourceBadge } from "@/components/guides/source-badge"
import { EventStatusBadge } from "@/components/home/events-roadmap-section"
import { SectionTitle } from "@/components/section-title"
import { Badge } from "@/components/ui/badge"
import {
  BRAINSTORM_PHASES,
  HOTFIX_KNOWN_ISSUES_NOTE,
  HOTFIX_NOTES,
  LIVE_EVENTS,
  OFFICIAL_LINKS,
  VERSION_ROADMAP,
  formatEventPeriod,
  formatKstDate,
} from "@/lib/content/updates"

/** `/guides` 이벤트 · 로드맵 탭 — 이벤트 전체, 버전 캘린더, 브레인스토밍 4단계, 핫픽스, 공식 채널 */
export function EventsRoadmapPanel() {
  return (
    <div className="space-y-6">
      <section aria-labelledby="all-events-heading" className="space-y-3">
        <SectionTitle as="h2" id="all-events-heading" className="flex items-center gap-2 text-base">
          <GiftIcon className="text-primary size-4" />
          이벤트 · 감사 보상
        </SectionTitle>
        <ul className="grid gap-3 md:grid-cols-2">
          {LIVE_EVENTS.map((e) => (
            <li key={e.id} className="surface flex flex-col gap-2 rounded-xl p-4">
              <div className="flex flex-wrap items-center justify-between gap-1.5">
                <Badge variant="secondary">{e.category}</Badge>
                <EventStatusBadge event={e} />
              </div>
              <p className="font-semibold">{e.title}</p>
              <p className="text-muted-foreground text-sm leading-relaxed">{e.summary}</p>
              {e.rewards.length ? <p className="text-sm">보상: {e.rewards.join(" · ")}</p> : null}
              <div className="mt-auto flex flex-wrap items-center justify-between gap-1.5 pt-1">
                <p className="text-muted-foreground text-xs tabular-nums">{formatEventPeriod(e)}</p>
                <SourceBadge source={e.source} url={e.url} />
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="calendar-heading" className="space-y-3">
        <SectionTitle as="h2" id="calendar-heading" className="flex items-center gap-2 text-base">
          <CalendarRangeIcon className="text-primary size-4" />
          1.0 ~ 1.1 버전 캘린더
        </SectionTitle>
        <ol className="grid gap-3 lg:grid-cols-3">
          {VERSION_ROADMAP.map((p) => (
            <li key={p.id} className="surface flex flex-col gap-2 rounded-xl p-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-semibold">{p.version}</p>
                  <p className="text-muted-foreground text-xs tabular-nums">{p.periodLabel}</p>
                </div>
                <SourceBadge source={p.source} url={p.url} />
              </div>
              <ul className="space-y-1">
                {p.banners.map((b) => (
                  <li key={b.name} className="bg-accent/50 rounded-lg px-2.5 py-1.5 text-sm">
                    <span className="font-semibold">{b.name}</span> 「{b.bannerTitle}」
                    <span className="text-muted-foreground block text-xs">{b.note}</span>
                  </li>
                ))}
              </ul>
              <ul className="text-muted-foreground list-disc space-y-0.5 pl-4 text-sm">
                {p.highlights.map((h) => <li key={h}>{h}</li>)}
              </ul>
              {p.caution ? (
                <p className="mt-auto flex gap-1.5 text-xs leading-relaxed text-amber-700 dark:text-amber-300">
                  <TriangleAlertIcon aria-hidden className="mt-0.5 size-3.5 shrink-0" />
                  {p.caution}
                </p>
              ) : null}
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="brainstorm-heading" className="space-y-3">
        <SectionTitle as="h2" id="brainstorm-heading" className="flex items-center gap-2 text-base">
          <BrainCircuitIcon className="text-primary size-4" />
          상설 모드 「브레인스토밍」 단계별 개방
        </SectionTitle>
        <ol className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {BRAINSTORM_PHASES.map((b, i) => (
            <li key={b.id} className="surface relative rounded-xl p-3">
              <span className="text-primary text-[11px] font-semibold tabular-nums">STEP {i + 1}</span>
              <p className="font-semibold">{b.name}</p>
              <p className="text-muted-foreground text-xs tabular-nums">{formatKstDate(b.opensOn)} 개방 · {b.version}</p>
            </li>
          ))}
        </ol>
        <p className="text-muted-foreground text-xs">
          출처: 공식 버전 캘린더 ·{" "}
          <a href={BRAINSTORM_PHASES[0]?.url} target="_blank" rel="noopener noreferrer" className="hover:text-foreground underline underline-offset-2">
            공식 X (EN)
          </a>
        </p>
      </section>

      <section aria-labelledby="hotfix-heading" className="space-y-3">
        <SectionTitle as="h2" id="hotfix-heading" className="flex items-center gap-2 text-base">
          <WrenchIcon className="text-primary size-4" />
          출시 직후 핫픽스 (12/14 ~ 12/15)
        </SectionTitle>
        <p className="text-muted-foreground text-xs leading-relaxed">
          핫픽스는 공식 웹 뉴스란이 아닌 인게임 「수정사항 및 최적화 안내」로 배포되었습니다. 원문 링크는 커뮤니티에 공유된 인게임 공지 전문입니다.
        </p>
        <ol className="grid gap-3 md:grid-cols-2">
          {HOTFIX_NOTES.map((h) => (
            <li key={h.id} className="surface flex flex-col gap-2 rounded-xl p-4">
              <div className="flex items-start justify-between gap-2">
                <p className="font-semibold">
                  <span className="tabular-nums">{formatKstDate(h.date)}</span> · {h.title}
                </p>
                <SourceBadge source={h.source} url={h.url} />
              </div>
              <ul className="list-disc space-y-0.5 pl-4 text-sm leading-relaxed">
                {h.items.map((it) => <li key={it}>{it}</li>)}
              </ul>
            </li>
          ))}
        </ol>
        <p className="text-muted-foreground text-xs">{HOTFIX_KNOWN_ISSUES_NOTE}</p>
      </section>

      <section aria-labelledby="official-links-heading" className="space-y-3">
        <SectionTitle as="h2" id="official-links-heading" className="flex items-center gap-2 text-base">
          <LinkIcon className="text-primary size-4" />
          공식 채널
        </SectionTitle>
        <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {OFFICIAL_LINKS.map((l) => (
            <li key={l.id}>
              <a
                href={l.url}
                target="_blank"
                rel="noopener noreferrer"
                className="group surface-interactive flex h-full items-center justify-between gap-2 rounded-xl p-3"
              >
                <span className="min-w-0">
                  <span className="group-hover:text-primary block text-sm font-semibold transition-colors">{l.label}</span>
                  <span className="text-muted-foreground block truncate text-xs">{l.description}</span>
                </span>
                <ExternalLinkIcon aria-hidden className="text-muted-foreground group-hover:text-primary size-4 shrink-0" />
              </a>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
