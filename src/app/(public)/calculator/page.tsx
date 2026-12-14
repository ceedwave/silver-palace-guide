import type { Metadata } from "next"

import { PageHeader } from "@/components/layout/page-header"
import { Calculator } from "@/components/my/calculator"
import { getCalcData } from "@/lib/data/queries"

export const metadata: Metadata = {
  title: "육성 재화 계산기",
  description: "보유 캐릭터의 목표 레벨·스킬까지 부족한 재화와 필요 활력을 자동 계산합니다.",
}

export default async function CalculatorPage() {
  const data = await getCalcData()
  return (
    <>
      <PageHeader title="육성 재화 & 활력 계산기" description="내 박스와 보유 재화를 기준으로 부족분을 계산합니다 · 로그인하면 기기 간 동기화" />
      <Calculator {...data} />
    </>
  )
}
