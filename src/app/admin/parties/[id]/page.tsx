import { notFound } from "next/navigation"

import { AdminPageHeader } from "@/components/admin/page-parts"
import { StatusBadge } from "@/components/admin/status-badge"
import { createClient } from "@/lib/supabase/server"

import { getPartyEditorOptions } from "../data"
import { PartyEditor } from "../party-editor"

export default async function EditPartyPage({ params }: PageProps<"/admin/parties/[id]">) {
  const { id } = await params
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound()
  const supabase = await createClient()
  const [{ data }, options] = await Promise.all([supabase.from("party_presets").select("*").eq("id", id).maybeSingle(), getPartyEditorOptions()])
  if (!data) notFound()
  return (
    <>
      <AdminPageHeader title={data.title} back={{ href: "/admin/parties", label: "파티 목록" }} action={<StatusBadge status={data.status} publishAt={data.publish_at} />} />
      <PartyEditor key={data.updated_at} initial={data} options={options} />
    </>
  )
}
