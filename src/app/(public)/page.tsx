import { BookOpenIcon, CalculatorIcon, GemIcon, PuzzleIcon, SearchCheckIcon, SwordsIcon, TimerIcon, UsersRoundIcon } from "lucide-react"
import Link from "next/link"

import { ChecklistPanel } from "@/components/my/checklist-panel"
import { BannerCountdown } from "@/components/home/banner-countdown"
import { CodesCard } from "@/components/home/codes-card"
import { ElementBadge } from "@/components/element-badge"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { REACTOR_ELEMENTS } from "@/lib/constants/game"
import { getHomeData } from "@/lib/data/queries"

const HUBS = [
  { href: "/characters", title: "캐릭터 도감", desc: "속성·역할군·신분 필터", icon: UsersRoundIcon },
  { href: "/parties", title: "추천 파티", desc: "고점/대체 & 로테이션", icon: SwordsIcon },
  { href: "/motives", title: "동기 카드", desc: "전무·대체 효율 비교", icon: BookOpenIcon },
  { href: "/cases", title: "추리 수첩", desc: "사건 분기·단서 트래커", icon: SearchCheckIcon },
  { href: "/parties/builder", title: "촉매 빌더", desc: "14코스트 시뮬레이터", icon: PuzzleIcon },
  { href: "/calculator", title: "육성 계산기", desc: "부족 재화·활력", icon: CalculatorIcon },
  { href: "/guides", title: "장비·계시·촉매", desc: "4세트·코어·용어사전", icon: GemIcon },
]

export default async function HomePage() {
  const { codes, banners, patchVersion } = await getHomeData()

  return (
    <div className="space-y-8">
      <section className="bg-brand-gradient relative overflow-hidden rounded-2xl p-6 text-white shadow-sm md:p-8">
        <p className="text-sm font-medium text-white/80">2026.12.14 출시</p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight md:text-3xl">실버 팰리스 가이드북</h1>
        <p className="mt-2 max-w-xl text-sm text-white/90">
          캐릭터·동기 카드·파티 조합부터 촉매 14코스트, 추리 수첩까지 한눈에 확인하세요.
        </p>
        {patchVersion ? (
          <span className="mt-4 inline-block rounded-full bg-white/20 px-3 py-1 text-xs font-semibold tabular-nums backdrop-blur-sm">
            기준 패치 v{patchVersion}
          </span>
        ) : null}
      </section>

      <section aria-labelledby="codes-heading">
        <CodesCard codes={codes} />
      </section>

      <section aria-labelledby="banners-heading">
        <Card>
          <CardHeader>
            <CardTitle id="banners-heading" className="flex items-center gap-2">
              <TimerIcon className="text-primary size-5" />
              진행 중 픽업
            </CardTitle>
            <CardDescription>캐릭터·동기 카드 픽업 배너의 남은 시간입니다.</CardDescription>
          </CardHeader>
          <CardContent>
            <BannerCountdown banners={banners} />
          </CardContent>
        </Card>
      </section>

      <section aria-labelledby="todo-heading">
        <Card>
          <CardHeader>
            <CardTitle id="todo-heading">오늘의 숙제</CardTitle>
            <CardDescription>이 기기에 저장되며 로그인하면 기기 간 동기화됩니다.</CardDescription>
          </CardHeader>
          <CardContent>
            <ChecklistPanel />
          </CardContent>
        </Card>
      </section>

      <section aria-label="바로가기" className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
        {HUBS.map(({ href, title, desc, icon: Icon }) => (
          <Link key={href} href={href} className="group">
            <Card className="group-hover:border-primary/40 h-full transition-colors">
              <CardContent className="space-y-2">
                <span className="bg-accent text-accent-foreground flex size-9 items-center justify-center rounded-lg">
                  <Icon className="size-5" />
                </span>
                <p className="font-semibold">{title}</p>
                <p className="text-muted-foreground text-xs">{desc}</p>
              </CardContent>
            </Card>
          </Link>
        ))}
      </section>

      <section aria-labelledby="elements-heading">
        <h2 id="elements-heading" className="mb-3 text-sm font-semibold">
          7대 리액터 속성
        </h2>
        <div className="flex flex-wrap gap-2">
          {REACTOR_ELEMENTS.map((e) => (
            <ElementBadge key={e.key} element={e.key} />
          ))}
        </div>
      </section>
    </div>
  )
}
