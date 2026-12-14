import { AdminPageHeader } from "@/components/admin/page-parts"

import { CharacterForm } from "../character-form"

export default function NewCharacterPage() {
  return (
    <>
      <AdminPageHeader title="새 캐릭터" back={{ href: "/admin/characters", label: "캐릭터 목록" }} />
      <CharacterForm />
    </>
  )
}
