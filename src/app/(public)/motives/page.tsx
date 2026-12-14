import type { Metadata } from "next"

import { MotiveBrowser } from "@/components/character/motive-browser"
import { PageHeader } from "@/components/layout/page-header"
import { getMotives } from "@/lib/data/queries"

export const metadata: Metadata = {
  title: "동기 카드 도감",
  description: "신분별 동기 카드 패시브와 추천 캐릭터를 확인하세요.",
}

export default async function MotivesPage() {
  const motives = await getMotives()
  return (
    <>
      <PageHeader title="동기 카드 도감" description="신분이 일치하는 캐릭터에게만 고유 패시브가 발동합니다." />
      <MotiveBrowser motives={motives} />
    </>
  )
}
