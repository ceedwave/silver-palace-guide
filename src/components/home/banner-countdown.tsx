"use client"

import { ChevronRightIcon } from "lucide-react"
import Link from "next/link"

import { Badge } from "@/components/ui/badge"
import { useNow } from "@/lib/use-now"
import { EntityArt } from "@/components/visual/entity-art"
import type { HomeBanner } from "@/lib/data/queries"

const pad = (n: number) => String(n).padStart(2, "0")

function remaining(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000))
  return { d: Math.floor(s / 86400), h: Math.floor((s % 86400) / 3600), m: Math.floor((s % 3600) / 60), s: s % 60 }
}

export function BannerCountdown({ banners }: { banners: HomeBanner[] }) {
  const now = useNow(1000)

  const live = banners.filter((b) => now === null || new Date(b.ends_at).getTime() > now)
  const active = live.filter((b) => now !== null && new Date(b.starts_at).getTime() <= now)
  const upcoming = live.filter((b) => now !== null && new Date(b.starts_at).getTime() > now)
  // 첫 렌더(now=null)에는 서버 데이터 그대로 "진행 중"으로 간주 (시간 표시만 마운트 후)
  const list = now === null ? live : [...active, ...upcoming]

  if (list.length === 0) {
    return <p className="text-muted-foreground text-sm">진행 중인 픽업 배너가 없습니다.</p>
  }

  return (
    <ul className="grid gap-3 sm:grid-cols-2">
      {list.map((b) => {
        const isUpcoming = now !== null && new Date(b.starts_at).getTime() > now
        const target = new Date(isUpcoming ? b.starts_at : b.ends_at).getTime()
        const r = now === null ? null : remaining(target - now)
        const first = b.featured[0]
        const primaryHref = first
          ? first.kind === "character"
            ? `/characters/${first.slug}`
            : `/motives#${first.slug}`
          : b.banner_type === "motive"
            ? "/motives"
            : "/characters"
        const segments = r
          ? [
              ...(r.d > 0 ? [{ v: String(r.d), u: "일" }] : []),
              { v: pad(r.h), u: "시" },
              { v: pad(r.m), u: "분" },
              { v: pad(r.s), u: "초" },
            ]
          : null
        return (
          <li key={b.id} className="group surface-interactive relative flex min-w-0 flex-col overflow-hidden rounded-xl @container">
            {/* 16:9 배너 + 메탈릭 글래스 오버레이 */}
            <div className="relative aspect-[16/9] overflow-hidden">
              {b.banner_image_url || !first ? (
                <EntityArt
                  name={b.title}
                  kind="banner"
                  src={b.banner_image_url ?? first?.image}
                  imgClassName="transition-transform duration-500 group-hover:scale-[1.05]"
                  hideOverlayBadges
                  className="absolute inset-0 aspect-auto h-full rounded-none"
                />
              ) : (
                <EntityArt
                  name={first.name}
                  src={first.image}
                  element={first.element}
                  identity={first.identity}
                  role={first.role}
                  rarity={first.rarity}
                  kind={first.kind === "motive" ? "motive" : "character"}
                  imgClassName="transition-transform duration-500 group-hover:scale-[1.05]"
                  hideOverlayBadges
                  className="absolute inset-0 aspect-auto h-full rounded-none"
                />
              )}
              <span aria-hidden className="pointer-events-none absolute inset-0 z-[3] bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
              <div className="absolute top-2 left-2 z-[4] flex flex-wrap items-center gap-1.5">
                <Badge variant="secondary" className="bg-background/80 backdrop-blur-md">{b.banner_type === "motive" ? "동기 카드" : "캐릭터"} 픽업</Badge>
                {isUpcoming ? (
                  <Badge variant="outline" className="bg-background/80 backdrop-blur-md">예정</Badge>
                ) : (
                  <span
                    className="inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-semibold backdrop-blur-md"
                    style={{
                      backgroundColor: "var(--live-bg)",
                      color: "var(--live-fg)",
                      borderColor: "var(--live-border)",
                    }}
                  >
                    <span
                      aria-hidden
                      className="size-1.5 animate-pulse rounded-full"
                      style={{
                        backgroundColor: "var(--live-dot)",
                        boxShadow: "0 0 6px var(--live-dot)",
                      }}
                    />
                    진행 중
                  </span>
                )}
              </div>
              <div className="glass absolute inset-x-2 bottom-2 z-[4] flex min-w-0 items-center justify-center @[16rem]:justify-between gap-2 rounded-lg border px-2.5 py-2">
                <p className="text-muted-foreground hidden min-w-0 truncate text-[11px] font-medium @[16rem]:block">{isUpcoming ? "시작까지" : "종료까지"}</p>
                <p className="flex shrink-0 items-center gap-1 tabular-nums" aria-live="off">
                  {segments ? (
                    segments.map((seg) => (
                      <span key={seg.u} className="bg-background/60 inline-flex items-baseline gap-0.5 rounded-md border px-1.5 py-0.5">
                        <span className="text-primary text-sm leading-none font-bold">{seg.v}</span>
                        <span className="text-muted-foreground text-[9px] leading-none">{seg.u}</span>
                      </span>
                    ))
                  ) : (
                    <span className="text-muted-foreground text-sm">--:--:--</span>
                  )}
                </p>
              </div>
            </div>
            <div className="min-w-0 space-y-1 p-3">
              <div className="flex items-start justify-between gap-1.5">
                <p className="line-clamp-2 text-sm leading-snug font-semibold [text-wrap:balance]">
                  <Link
                    href={primaryHref}
                    className="group-hover:text-primary transition-colors after:absolute after:inset-0 after:z-[5] focus-visible:outline-none"
                  >
                    {b.title}
                  </Link>
                </p>
                <ChevronRightIcon className="text-muted-foreground group-hover:text-primary mt-0.5 size-4 shrink-0 transition-transform group-hover:translate-x-0.5" />
              </div>
              <p className="text-muted-foreground relative z-[6] truncate text-xs">
                {b.featured.map((f, i) => (
                  <span key={f.slug}>
                    {i > 0 ? ", " : ""}
                    <Link
                      href={f.kind === "character" ? `/characters/${f.slug}` : `/motives#${f.slug}`}
                      className="hover:text-primary underline-offset-2 hover:underline"
                    >
                      {f.name}
                    </Link>
                  </span>
                ))}
              </p>
            </div>
          </li>
        )
      })}
    </ul>
  )
}
