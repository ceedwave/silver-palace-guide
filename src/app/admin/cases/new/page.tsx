import { AdminPageHeader } from "@/components/admin/page-parts"

import { CaseForm } from "../case-form"

export default function NewCasePage() {
  return (
    <>
      <AdminPageHeader title="새 사건" description="저장 후 분기 트리와 단서를 편집할 수 있습니다." back={{ href: "/admin/cases", label: "사건 목록" }} />
      <CaseForm />
    </>
  )
}
