import type { Metadata } from "next"
import { Suspense } from "react"

import { NotebookApp } from "@/components/caseboard/notebook-app"
import { PageHeader } from "@/components/layout/page-header"

export const metadata: Metadata = {
  title: "자유 사건 수첩",
  description: "공략이 없는 챕터도 직접 장면·분기·퍼즐 노드를 이어 붙여 기록하는 나만의 사건 보드",
}

export default function NotebookPage() {
  return (
    <>
      <PageHeader title="자유 사건 수첩" description="노드·연결선·단서 칩·가설 메모를 자유롭게 편집 · 로그인하면 기기 간 동기화" />
      <Suspense fallback={<div className="bg-muted h-40 animate-pulse rounded-xl" />}>
        <NotebookApp />
      </Suspense>
    </>
  )
}
