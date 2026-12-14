import { AdminPageHeader } from "@/components/admin/page-parts"

import { MaterialForm } from "../material-form"

export default function NewMaterialPage() {
  return (
    <>
      <AdminPageHeader title="새 육성 재화" back={{ href: "/admin/materials", label: "재화 목록" }} />
      <MaterialForm />
    </>
  )
}
