"use client"

import { CalendarRangeIcon, ChevronRightIcon, GiftIcon, GraduationCapIcon, MapIcon } from "lucide-react"
import Link from "next/link"

import { SourceBadge } from "@/components/guides/source-badge"
import { SectionTitle } from "@/components/section-title"
import { Badge } from "@/components/ui/badge"
import {
  LIVE_EVENTS,
  OFFICIAL_LINKS,
  VERSION_ROADMAP,
  currentRoadmapPhaseId,
  daysUntil,
  eventPhase,
  formatEventPeriod,
  type LiveEvent,
} from "@/lib/content/updates"
import { useNow } from "@/lib/use-now"
import { cn } from "@/lib/utils"

/** 진행 상태 + D-day 배지. 첫 렌더(now=null)에는 시간 의존 표시를 숨겨 hydration 불일치 방지 (BannerCountdown과 동일 패턴) */
export function EventStatusBadge({ event }: { event: Pick<LiveEvent, "startsAt" | "endsAt"> }) {
  const now = useNow(60_000)
  if (now === null) return <Badge variant="outline" className="text-muted-foreground">기간 한정</Badge>

  const phase = eventPhase(event, now)
  if (phase === "ended") return <Badge variant="outline" className="text-muted-foreground">종료</Badge>
  if (phase === "upcoming") return <Badge variant="outline" className="tabular-nums">예정 · D-{daysUntil(event.startsAt, now)}</Badge>

  const left = event.endsAt ? daysUntil(event.endsAt, now) : null
  return (
    <span
      className="inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-semibold tabular-nums"
      style={{ backgroundColor: "var(--live-bg)", color: "var(--live-fg)", borderColor: "var(--live-border)" }}
    >
      <span aria-hidden className="size-1.5 animate-pulse rounded-full" style={{ backgroundColor: "var(--live-dot)", boxShadow: "0 0 6px var(--live-dot)" }} />
      진행 중{left === null ? "" : left === 0 ? " · 오늘 마감" : ` · D-${left}`}
    </span>
  )
}

const byEnd = (a: LiveEvent, b: LiveEvent) => (a.endsAt ? Date.parse(a.endsAt) : Infinity) - (b.endsAt ? Date.parse(b.endsAt) : Infinity)

/** 홈 벤토 — 진행 중 이벤트·감사 보상(8칸) + 1.0~1.1 로드맵 요약·공식 채널(4칸) */
export function EventsRoadmapSection() {
  const now = useNow(60_000)
  const events = LIVE_EVENTS.filter((e) => now === null || eventPhase(e, now) !== "ended").sort(byEnd)
  const currentId = now === null ? null : currentRoadmapPhaseId(now)

  return (
    <>
      <section aria-labelledby="events-heading" className="surface min-w-0 rounded-2xl p-4 xl:col-span-8">
        <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
          <div>
            <SectionTitle as="h2" id="events-heading" className="flex items-center gap-2 text-base">
              <GiftIcon className="text-primary size-4" />
              진행 중 이벤트 & 감사 보상
            </SectionTitle>
            <p className="text-muted-foreground mt-0.5 text-xs">공식 공지 기준 일정입니다 (서버 시간·지역별 상이).</p>
          </div>
          <div className="flex flex-wrap gap-1.5 text-xs">
            <Link href="/guides?tab=beginner" className="hover:bg-accent inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 font-medium transition-colors">
              <GraduationCapIcon className="size-3.5" />
              입문 가이드
            </Link>
            <Link href="/guides?tab=events" className="hover:bg-accent inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 font-medium transition-colors">
              전체 일정
              <ChevronRightIcon className="size-3.5" />
            </Link>
          </div>
        </div>
        {events.length === 0 ? (
          <p className="text-muted-foreground text-sm">진행 중인 이벤트가 없습니다.</p>
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2">
            {events.map((e) => (
              <li key={e.id} className="bg-card/60 flex min-w-0 flex-col gap-2 rounded-xl border p-3">
                <div className="flex flex-wrap items-center justify-between gap-1.5">
                  <Badge variant="secondary">{e.category}</Badge>
                  <EventStatusBadge event={e} />
                </div>
                <p className="text-sm leading-snug font-semibold">{e.title}</p>
                <p className="text-muted-foreground line-clamp-2 text-xs leading-relaxed">{e.summary}</p>
                {e.rewards.length ? (
                  <ul className="flex flex-wrap gap-1">
                    {e.rewards.map((r) => (
                      <li key={r} className="bg-accent/60 text-accent-foreground rounded-md px-1.5 py-0.5 text-[11px]">{r}</li>
                    ))}
                  </ul>
                ) : null}
                <div className="mt-auto flex flex-wrap items-center justify-between gap-1.5 pt-1">
                  <p className="text-muted-foreground text-[11px] tabular-nums">{formatEventPeriod(e)}</p>
                  <SourceBadge source={e.source} url={e.url} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="roadmap-heading" className="surface flex min-w-0 flex-col gap-4 rounded-2xl p-4 xl:col-span-4">
        <div>
          <SectionTitle as="h2" id="roadmap-heading" className="mb-3 flex items-center gap-2 text-base">
            <CalendarRangeIcon className="text-primary size-4" />
            버전 로드맵
          </SectionTitle>
          <ol className="relative space-y-3 border-l pl-4">
            {VERSION_ROADMAP.map((p) => {
              const isCurrent = p.id === currentId
              return (
                <li key={p.id} className="relative">
                  <span
                    aria-hidden
                    className={cn("absolute top-1.5 -left-[21px] size-2.5 rounded-full border-2", isCurrent ? "border-primary bg-primary" : "bg-background border-border")}
                    style={isCurrent ? { boxShadow: "0 0 8px var(--primary)" } : undefined}
                  />
                  <p className="flex flex-wrap items-center gap-1.5 text-sm font-semibold">
                    {p.version}
                    {isCurrent ? <Badge className="h-4 px-1.5 text-[10px]">현재</Badge> : null}
                  </p>
                  <p className="text-muted-foreground text-[11px] tabular-nums">{p.periodLabel}</p>
                  <p className="mt-0.5 text-xs">
                    {p.banners.map((b) => `${b.name} 「${b.bannerTitle}」`).join(" · ")}
                  </p>
                </li>
              )
            })}
          </ol>
          <Link href="/guides?tab=events" className="text-primary mt-3 inline-flex items-center gap-1 text-xs font-medium hover:underline">
            <MapIcon className="size-3.5" />
            로드맵·핫픽스 자세히
          </Link>
        </div>
        <div className="mt-auto">
          <p className="text-muted-foreground mb-2 text-xs font-medium">공식 채널</p>
          <ul className="flex flex-wrap gap-1.5">
            {OFFICIAL_LINKS.map((l) => (
              <li key={l.id}>
                <a
                  href={l.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  title={l.description}
                  className="hover:bg-accent hover:text-primary inline-flex items-center rounded-md border px-2 py-1 text-[11px] font-medium transition-colors"
                >
                  {l.label}
                </a>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </>
  )
}
