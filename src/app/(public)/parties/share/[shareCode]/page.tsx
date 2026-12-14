import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { Suspense } from "react"

import { BuildSummary } from "@/components/party/build-summary"
import { Skeleton } from "@/components/layout/skeleton"
import { Button } from "@/components/ui/button"
import { SHARE_CODE_RE } from "@/lib/builder/party"
import { parseCatalystPlan, parseMembers } from "@/lib/data/parse"
import { getSharedBuild } from "@/lib/data/queries"

// 공개 여부를 모를 때 제목·내용을 노출하지 않도록 정적 메타만 사용한다 (OG 이미지는 별도 라우트).
export const metadata: Metadata = {
  title: "공유된 파티 빌드",
  description: "촉매 14코스트 빌더로 만든 파티 빌드",
  robots: { index: false },
}

export default function SharedBuildPage({ params }: PageProps<"/parties/share/[shareCode]">) {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full rounded-xl" />}>
      <Inner params={params} />
    </Suspense>
  )
}

async function Inner({ params }: { params: Promise<{ shareCode: string }> }) {
  const { shareCode } = await params
  if (!SHARE_CODE_RE.test(shareCode)) notFound()
  const d = await getSharedBuild(shareCode)
  if (!d) notFound()

  const members = parseMembers(d.build.members)
  const plan = parseCatalystPlan(d.build.catalyst_plan)
  const chars = new Map(d.characters.map((c) => [c.id, c]))
  const slots = [1, 2, 3, 4].map((n) => ({
    slot: n,
    character: chars.get(members.find((m) => m.slot === n)?.characterId ?? "") ?? null,
    catalystIds: plan.slots.find((s) => s.slot === n)?.catalystIds ?? [],
  }))

  return (
    <article className="space-y-5">
      <header className="space-y-1">
        <p className="text-muted-foreground text-xs">공유된 촉매 빌드</p>
        <h1 className="text-2xl font-bold tracking-tight [text-wrap:balance]">{d.build.title}</h1>
      </header>
      <BuildSummary slots={slots} catalysts={d.catalysts} />
      <div className="flex flex-wrap gap-2">
        <Button asChild><Link href="/parties/builder">나도 빌드 만들기</Link></Button>
      </div>
    </article>
  )
}
