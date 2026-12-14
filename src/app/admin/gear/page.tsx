import { AdminPageHeader } from "@/components/admin/page-parts"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { createClient } from "@/lib/supabase/server"

import { CatalystsEditor, EpiphaniesEditor, EquipmentSetsEditor } from "./gear-editors"

const TABS = ["sets", "epiphanies", "catalysts"] as const

export default async function AdminGearPage({ searchParams }: PageProps<"/admin/gear">) {
  const sp = await searchParams
  const tab = TABS.find((t) => t === sp.tab) ?? "sets"
  const supabase = await createClient()
  const [sets, epiphanies, catalysts] = await Promise.all([
    supabase.from("equipment_sets").select("*").order("name_ko"),
    supabase.from("epiphanies").select("*").order("name_ko"),
    supabase.from("catalysts").select("*").order("cost").order("name_ko"),
  ])

  return (
    <>
      <AdminPageHeader title="장비 · 계시 · 촉매" description="4세트 장비 효과, 계시 코어 장신구, 촉매(1~6코스트) 마스터" />
      <Tabs defaultValue={tab}>
        <TabsList className="mb-2">
          <TabsTrigger value="sets">4세트 장비 ({sets.data?.length ?? 0})</TabsTrigger>
          <TabsTrigger value="epiphanies">계시 ({epiphanies.data?.length ?? 0})</TabsTrigger>
          <TabsTrigger value="catalysts">촉매 ({catalysts.data?.length ?? 0})</TabsTrigger>
        </TabsList>
        <TabsContent value="sets">
          <EquipmentSetsEditor rows={sets.data ?? []} />
        </TabsContent>
        <TabsContent value="epiphanies">
          <EpiphaniesEditor rows={epiphanies.data ?? []} />
        </TabsContent>
        <TabsContent value="catalysts">
          <CatalystsEditor rows={catalysts.data ?? []} />
        </TabsContent>
      </Tabs>
    </>
  )
}
