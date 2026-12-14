import { AdminPageHeader, requestTime } from "@/components/admin/page-parts"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { createClient } from "@/lib/supabase/server"

import { BannersEditor, GlossaryEditor, RedeemCodesEditor } from "./codes-editors"

const TABS = ["codes", "banners", "glossary"] as const

export default async function AdminCodesPage({ searchParams }: PageProps<"/admin/codes">) {
  const sp = await searchParams
  const tab = TABS.find((t) => t === sp.tab) ?? "codes"
  const supabase = await createClient()
  const [codes, banners, glossary, characters, motives] = await Promise.all([
    supabase.from("redeem_codes").select("*").order("created_at", { ascending: false }).limit(300),
    supabase.from("banners").select("*").order("starts_at", { ascending: false }).limit(200),
    supabase.from("glossary_terms").select("*").order("category").order("term_ko"),
    supabase.from("characters").select("id, name_ko, rarity").order("rarity", { ascending: false }).order("name_ko"),
    supabase.from("motives").select("id, name_ko, rarity").order("rarity", { ascending: false }).order("name_ko"),
  ])
  const now = requestTime()

  return (
    <>
      <AdminPageHeader title="리딤코드 · 픽업 배너 · 용어사전" />
      <Tabs defaultValue={tab}>
        <TabsList className="mb-2">
          <TabsTrigger value="codes">리딤코드 ({codes.data?.length ?? 0})</TabsTrigger>
          <TabsTrigger value="banners">픽업 배너 ({banners.data?.length ?? 0})</TabsTrigger>
          <TabsTrigger value="glossary">용어사전 ({glossary.data?.length ?? 0})</TabsTrigger>
        </TabsList>
        <TabsContent value="codes">
          <RedeemCodesEditor rows={codes.data ?? []} now={now} />
        </TabsContent>
        <TabsContent value="banners">
          <BannersEditor rows={banners.data ?? []} characters={characters.data ?? []} motives={motives.data ?? []} now={now} />
        </TabsContent>
        <TabsContent value="glossary">
          <GlossaryEditor rows={glossary.data ?? []} />
        </TabsContent>
      </Tabs>
    </>
  )
}
