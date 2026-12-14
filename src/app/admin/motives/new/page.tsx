import { AdminPageHeader } from "@/components/admin/page-parts"

import { MotiveForm } from "../motive-form"

export default function NewMotivePage() {
  return (
    <>
      <AdminPageHeader title="새 동기 카드" back={{ href: "/admin/motives", label: "동기 카드 목록" }} />
      <MotiveForm />
    </>
  )
}
