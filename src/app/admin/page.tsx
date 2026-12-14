import { ComingSoon, PageHeader } from "@/components/layout/page-header"

export default function AdminDashboardPage() {
  return (
    <>
      <PageHeader title="관리자 대시보드" description="검수 대기 큐 · 오류 제보 · 예약 공개 현황" />
      <ComingSoon phase="Phase 2">마스터 데이터 CRUD와 검수 큐가 이곳에 표시됩니다.</ComingSoon>
    </>
  )
}
