import { AdminPageHeader } from "@/components/admin/page-parts"

import { getPartyEditorOptions } from "../data"
import { PartyEditor } from "../party-editor"

export default async function NewPartyPage() {
  const options = await getPartyEditorOptions()
  return (
    <>
      <AdminPageHeader title="새 파티 프리셋" back={{ href: "/admin/parties", label: "파티 목록" }} />
      <PartyEditor options={options} />
    </>
  )
}
