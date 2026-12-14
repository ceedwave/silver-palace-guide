import { notFound } from "next/navigation"

import { AdminPageHeader } from "@/components/admin/page-parts"
import { StatusBadge } from "@/components/admin/status-badge"
import { createClient } from "@/lib/supabase/server"

import { MotiveForm } from "../motive-form"

export default async function EditMotivePage({ params }: PageProps<"/admin/motives/[id]">) {
  const { id } = await params
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound()
  const supabase = await createClient()
  const { data } = await supabase.from("motives").select("*").eq("id", id).maybeSingle()
  if (!data) notFound()
  return (
    <>
      <AdminPageHeader title={data.name_ko} back={{ href: "/admin/motives", label: "동기 카드 목록" }} action={<StatusBadge status={data.status} publishAt={data.publish_at} />} />
      <MotiveForm key={data.updated_at} initial={data} />
    </>
  )
}
