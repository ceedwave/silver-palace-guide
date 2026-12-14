import type { Metadata } from "next"

import { ComingSoon, PageHeader } from "@/components/layout/page-header"

export const metadata: Metadata = { title: "추리 수첩" }

export default function CasesPage() {
  return (
    <>
      <PageHeader title="추리 수첩" description="공식 사건 분기 트래커 · 단서 퍼즐 · 자유 사건 수첩" />
      <ComingSoon phase="Phase 4">비주얼 노드 플로우와 스포일러 방어 모드가 이곳에 표시됩니다.</ComingSoon>
    </>
  )
}
