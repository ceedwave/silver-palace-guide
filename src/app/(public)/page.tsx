import { ArrowRightIcon, BookOpenIcon, CalculatorIcon, ChevronRightIcon, GemIcon, ListChecksIcon, PuzzleIcon, SearchCheckIcon, SwordsIcon, TimerIcon, UsersRoundIcon } from "lucide-react"
import Link from "next/link"

import { ChecklistPanel } from "@/components/my/checklist-panel"
import { BannerCountdown } from "@/components/home/banner-countdown"
import { CodesCard } from "@/components/home/codes-card"
import { EventsRoadmapSection } from "@/components/home/events-roadmap-section"
import { SectionTitle } from "@/components/section-title"
import { REACTOR_ELEMENTS } from "@/lib/constants/game"
import { getHomeData } from "@/lib/data/queries"
import { cn } from "@/lib/utils"

const HUBS = [
  { href: "/characters", title: "캐릭터 도감", desc: "속성·역할군·신분 필터", icon: UsersRoundIcon },
  { href: "/parties", title: "추천 파티", desc: "고점/대체 & 로테이션", icon: SwordsIcon },
  { href: "/motives", title: "동기 카드", desc: "전무·대체 효율 비교", icon: BookOpenIcon },
  { href: "/cases", title: "추리 수첩", desc: "사건 분기·단서 트래커", icon: SearchCheckIcon },
  { href: "/parties/builder", title: "촉매 빌더", desc: "14코스트 시뮬레이터", icon: PuzzleIcon },
  { href: "/calculator", title: "육성 계산기", desc: "부족 재화·활력", icon: CalculatorIcon },
  { href: "/guides", title: "가이드 · 장비", desc: "입문·이벤트·4세트·용어", icon: GemIcon },
]

/** 홈 대시보드 — 12컬럼 시네마틱 벤토 그리드 (모바일·태블릿 1열 스택 · xl 이상 8/4 분할 — 사이드바 256px 감안) */
export default async function HomePage() {
  const { codes, banners, patchVersion } = await getHomeData()

  return (
    <div className="grid grid-cols-1 gap-3 md:gap-4 xl:grid-cols-12">
      {/* ── 상단: 히어로 + 오늘의 숙제 ── */}
      <section className="bg-metal-hero relative isolate min-w-0 overflow-hidden rounded-2xl border border-white/10 p-6 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.14),0_18px_40px_-20px_rgba(0,0,0,0.6)] md:p-8 xl:col-span-8">
        {/* 기하학 장식 */}
        <svg aria-hidden className="pointer-events-none absolute -top-10 -right-10 -z-10 size-72 opacity-40 md:size-96" viewBox="0 0 200 200" fill="none">
          <circle cx="100" cy="100" r="96" stroke="url(#hero-g)" strokeWidth="0.6" />
          <circle cx="100" cy="100" r="70" stroke="url(#hero-g)" strokeWidth="0.6" />
          <circle cx="100" cy="100" r="44" stroke="url(#hero-g)" strokeWidth="0.6" />
          <path d="M100 4 L196 100 L100 196 L4 100 Z" stroke="url(#hero-g)" strokeWidth="0.6" />
          <defs>
            <linearGradient id="hero-g" x1="0" y1="0" x2="200" y2="200" gradientUnits="userSpaceOnUse">
              <stop stopColor="#f1f4f9" />
              <stop offset="1" stopColor="#d6b46c" />
            </linearGradient>
          </defs>
        </svg>
        <div className="flex h-full flex-col justify-between gap-6">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-xs font-medium tracking-wide text-white/75">2026.12.14 출시</p>
              {patchVersion ? (
                <span className="rounded-full border border-[#d6b46c]/50 bg-[#d6b46c]/15 px-2.5 py-0.5 text-[11px] font-semibold text-[#f3dfa8] tabular-nums backdrop-blur-sm">
                  기준 패치 v{patchVersion}
                </span>
              ) : null}
            </div>
            <h1 className="mt-2 bg-gradient-to-r from-white via-[#eef1f6] to-[#ecd08c] bg-clip-text text-2xl font-bold tracking-tight text-transparent md:text-4xl">
              실버 팰리스 가이드북
            </h1>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-white/85">
              캐릭터·동기 카드·파티 조합부터 촉매 14코스트, 추리 수첩까지 한눈에 확인하세요.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              href="/characters"
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#d6b46c] px-3.5 py-2 text-sm font-semibold text-[#12151c] shadow-[inset_0_1px_0_rgba(255,255,255,0.5)] transition-colors hover:bg-[#e2c27a]"
            >
              캐릭터 도감
              <ArrowRightIcon className="size-4" />
            </Link>
            <Link
              href="/parties"
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-white/10 px-3.5 py-2 text-sm font-semibold text-white backdrop-blur-md transition-colors hover:bg-white/20"
            >
              추천 파티
            </Link>
          </div>
        </div>
      </section>

      <section aria-labelledby="todo-heading" className="surface min-w-0 rounded-2xl p-4 xl:col-span-4">
        <SectionTitle as="h2" id="todo-heading" className="mb-1 flex items-center gap-2 text-base">
          <ListChecksIcon className="text-primary size-4" />
          오늘의 숙제
        </SectionTitle>
        <p className="text-muted-foreground mb-3 text-xs">이 기기에 저장되며 로그인하면 기기 간 동기화됩니다.</p>
        <ChecklistPanel compact />
      </section>

      {/* ── 중단: 진행 중 픽업 쇼케이스 + 리딤코드 ── */}
      <section aria-labelledby="banners-heading" className="surface min-w-0 rounded-2xl p-4 xl:col-span-8">
        <div className="mb-3">
          <SectionTitle as="h2" id="banners-heading" className="flex items-center gap-2 text-base">
            <TimerIcon className="text-primary size-4" />
            진행 중 픽업
          </SectionTitle>
          <p className="text-muted-foreground mt-0.5 text-xs">캐릭터·동기 카드 픽업 배너의 남은 시간입니다.</p>
        </div>
        <BannerCountdown banners={banners} />
      </section>

      <section aria-labelledby="codes-heading" className="min-w-0 xl:col-span-4">
        <CodesCard codes={codes} compact className="h-full rounded-2xl" />
      </section>

      {/* ── 중단: 진행 중 이벤트·감사 보상 + 버전 로드맵·공식 채널 ── */}
      <EventsRoadmapSection />

      {/* ── 하단: 빠른 탐색 허브 + 7대 리액터 속성 ── */}
      <nav aria-label="바로가기" className="min-w-0 xl:col-span-8">
        <ul className="grid h-full grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
          {HUBS.map(({ href, title, desc, icon: Icon }, i) => (
            <li key={href} className={cn(i === 0 && "col-span-2")}>
              <Link href={href} className="group surface-interactive flex h-full flex-col gap-2 rounded-2xl p-4">
                <span className="flex items-center justify-between">
                  <span className="bg-accent text-accent-foreground flex size-9 items-center justify-center rounded-lg shadow-[inset_0_1px_0_var(--surface-highlight)]">
                    <Icon className="size-5" />
                  </span>
                  <ChevronRightIcon className="text-muted-foreground group-hover:text-primary size-4 transition-transform group-hover:translate-x-0.5" />
                </span>
                <span className="min-w-0">
                  <span className="group-hover:text-primary block font-semibold transition-colors">{title}</span>
                  <span className="text-muted-foreground block text-xs">{desc}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      <section aria-labelledby="elements-heading" className="surface min-w-0 rounded-2xl p-4 xl:col-span-4">
        <SectionTitle as="h2" id="elements-heading" className="mb-3 text-base">
          7대 리액터 속성
        </SectionTitle>
        <ul className="grid grid-cols-1 gap-1.5 sm:grid-cols-2 xl:grid-cols-1">
          {REACTOR_ELEMENTS.map((e) => (
            <li key={e.key}>
              <Link
                href={`/characters?element=${e.key}`}
                className="group hover:bg-accent/60 relative flex items-center gap-3 overflow-hidden rounded-lg border py-2 pr-3 pl-4 text-sm transition-colors"
                style={{ backgroundImage: `linear-gradient(90deg, color-mix(in oklab, var(--element-${e.key}-bg) 70%, transparent), transparent 70%)` }}
              >
                <span
                  aria-hidden
                  className="absolute inset-y-1.5 left-1.5 w-1 rounded-full"
                  style={{ backgroundColor: `var(--element-${e.key}-accent)`, boxShadow: `0 0 8px var(--element-${e.key}-accent)` }}
                />
                <span className="min-w-0 flex-1 truncate font-medium">{e.label}</span>
                <ChevronRightIcon className="text-muted-foreground group-hover:text-primary size-4 shrink-0 transition-transform group-hover:translate-x-0.5" />
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
