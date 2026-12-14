import type { Metadata } from "next"

import { ComingSoon, PageHeader } from "@/components/layout/page-header"

export const metadata: Metadata = { title: "캐릭터 도감" }

export default function CharactersPage() {
  return (
    <>
      <PageHeader title="캐릭터 도감" description="7개 리액터 속성 · 4대 역할군 · 6대 신분 · 별칭 통합 검색" />
      <ComingSoon phase="Phase 3">캐릭터 목록·필터와 상세 5탭이 이곳에 표시됩니다.</ComingSoon>
    </>
  )
}
