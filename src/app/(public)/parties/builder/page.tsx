import type { Metadata } from "next"

import { PageHeader } from "@/components/layout/page-header"
import { CatalystBuilder } from "@/components/party/catalyst-builder"
import { getCharacters, getGear } from "@/lib/data/queries"

export const metadata: Metadata = {
  title: "촉매 14코스트 빌더",
  description: "4인 파티와 슬롯당 최대 3개 촉매를 골라 14코스트 한도와 시너지를 실시간으로 확인하고 링크·PNG로 공유하세요.",
}

export default async function BuilderPage() {
  const [characters, gear] = await Promise.all([getCharacters(), getGear()])
  return (
    <>
      <PageHeader title="촉매 14코스트 시뮬레이터" description="파티 합계 14코스트 · 슬롯당 최대 3개 · 시너지 자동 집계" />
      <CatalystBuilder characters={characters} catalysts={gear.catalysts} />
    </>
  )
}
