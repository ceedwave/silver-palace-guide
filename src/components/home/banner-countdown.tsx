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
    <ul className="grid gap-3 md:grid-cols-2">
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
        return (
          <li
            key={b.id}
            className="group bg-card hover:border-primary/50 relative flex gap-3 rounded-xl border p-3 transition-all hover:shadow-md"
          >
            <div className="w-20 shrink-0 overflow-hidden rounded-xl">
              {first ? (
                <EntityArt
                  name={first.name}
                  src={first.image ?? b.banner_image_url ?? undefined}
                  element={first.element}
                  identity={first.identity}
                  role={first.role}
                  rarity={first.rarity}
                  kind={first.kind === "motive" ? "motive" : "character"}
                  imgClassName="group-hover:scale-[1.06]"
                  hideOverlayBadges
                />
              ) : (
                <EntityArt name={b.title} kind="banner" src={b.banner_image_url} imgClassName="group-hover:scale-[1.06]" />
              )}
            </div>
            <div className="min-w-0 flex-1 space-y-1.5">
              <div className="flex items-center justify-between gap-1.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  <Badge variant="secondary">{b.banner_type === "motive" ? "동기 카드" : "캐릭터"} 픽업</Badge>
                  {isUpcoming ? (
                    <Badge variant="outline">예정</Badge>
                  ) : (
                    <span
                      className="inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-semibold"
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
                <ChevronRightIcon className="text-muted-foreground group-hover:text-primary size-4 shrink-0 transition-transform group-hover:translate-x-0.5" />
              </div>
              <p className="text-sm leading-snug font-semibold [text-wrap:balance]">
                <Link
                  href={primaryHref}
                  className="group-hover:text-primary transition-colors after:absolute after:inset-0 focus-visible:outline-none"
                >
                  {b.title}
                </Link>
              </p>
              <p className="text-muted-foreground relative z-10 text-xs">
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
              <p className="text-primary text-lg font-bold tabular-nums" aria-live="off">
                {r ? (
                  <>
                    <span className="text-muted-foreground mr-1.5 text-xs font-medium">{isUpcoming ? "시작까지" : "종료까지"}</span>
                    {r.d > 0 ? `${r.d}일 ` : ""}
                    {pad(r.h)}:{pad(r.m)}:{pad(r.s)}
                  </>
                ) : (
                  <span className="text-muted-foreground">--:--:--</span>
                )}
              </p>
            </div>
          </li>
        )
      })}
    </ul>
  )
}
