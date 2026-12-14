import { notFound } from "next/navigation"

import { AdminPageHeader } from "@/components/admin/page-parts"
import { createClient } from "@/lib/supabase/server"

import { MaterialForm } from "../material-form"

export default async function EditMaterialPage({ params }: PageProps<"/admin/materials/[id]">) {
  const { id } = await params
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound()
  const supabase = await createClient()
  const { data } = await supabase.from("materials").select("*").eq("id", id).maybeSingle()
  if (!data) notFound()
  return (
    <>
      <AdminPageHeader title={data.name_ko} back={{ href: "/admin/materials", label: "재화 목록" }} />
      <MaterialForm key={data.updated_at} initial={data} />
    </>
  )
}
