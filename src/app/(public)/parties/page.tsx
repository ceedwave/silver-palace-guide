import type { Metadata } from "next"
import Link from "next/link"

import { PageHeader } from "@/components/layout/page-header"
import { Button } from "@/components/ui/button"
import { PartyBrowser } from "@/components/party/party-browser"
import { getParties } from "@/lib/data/queries"

export const metadata: Metadata = {
  title: "추천 파티",
  description: "고점·대체·가성비 추천 파티와 퀵스왑 로테이션, 촉매 14코스트 배치를 한눈에.",
}

export default async function PartiesPage() {
  const data = await getParties()
  return (
    <>
      <PageHeader title="추천 파티" description="고점 / 대체 / 가성비 파티와 퀵스왑 로테이션" />
      <div className="mb-4"><Button asChild variant="outline" size="sm"><Link href="/parties/builder">촉매 14코스트 빌더 열기</Link></Button></div>
      <PartyBrowser {...data} />
    </>
  )
}
