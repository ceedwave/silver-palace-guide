import { CalculatorIcon, GiftIcon, SearchCheckIcon, SwordsIcon, UsersRoundIcon } from "lucide-react"
import Link from "next/link"

import { ElementBadge } from "@/components/element-badge"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { REACTOR_ELEMENTS } from "@/lib/constants/game"

const QUICK_LINKS = [
  { href: "/characters", title: "캐릭터 도감", desc: "속성·역할군·신분 필터", icon: UsersRoundIcon },
  { href: "/parties", title: "추천 파티", desc: "고점/대체 & 촉매 14코스트", icon: SwordsIcon },
  { href: "/cases", title: "추리 수첩", desc: "사건 분기·단서 트래커", icon: SearchCheckIcon },
  { href: "/my", title: "내 정보", desc: "보유 캐릭터·숙제·동기화", icon: CalculatorIcon },
]

export default function HomePage() {
  return (
    <div className="space-y-8">
      <section className="bg-brand-gradient relative overflow-hidden rounded-2xl p-6 text-white shadow-sm md:p-8">
        <p className="text-sm font-medium text-white/80">2026.12.14 출시</p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight md:text-3xl">실버 팰리스 가이드북</h1>
        <p className="mt-2 max-w-xl text-sm text-white/90">
          캐릭터·동기 카드·파티 조합부터 촉매 14코스트, 추리 수첩까지 한눈에 확인하세요.
        </p>
      </section>

      <section aria-labelledby="codes-heading">
        <Card>
          <CardHeader>
            <CardTitle id="codes-heading" className="flex items-center gap-2">
              <GiftIcon className="text-primary size-5" />
              활성 리딤코드
            </CardTitle>
            <CardDescription>원클릭 복사와 픽업 카운트다운은 Phase 3에서 연결됩니다.</CardDescription>
          </CardHeader>
        </Card>
      </section>

      <section aria-label="바로가기" className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {QUICK_LINKS.map(({ href, title, desc, icon: Icon }) => (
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
