import type { Metadata } from "next"

import { ComingSoon, PageHeader } from "@/components/layout/page-header"

export const metadata: Metadata = { title: "추천 파티" }

export default function PartiesPage() {
  return (
    <>
      <PageHeader title="추천 파티" description="고점 / 대체 파티와 퀵스왑 로테이션, 촉매 14코스트 빌더" />
      <ComingSoon phase="Phase 3 · 4">파티 프리셋과 촉매 시뮬레이터가 이곳에 표시됩니다.</ComingSoon>
    </>
  )
}
