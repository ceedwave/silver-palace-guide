import { notFound } from "next/navigation"

import { AdminPageHeader } from "@/components/admin/page-parts"
import { StatusBadge } from "@/components/admin/status-badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { createClient } from "@/lib/supabase/server"

import { CharacterForm } from "../character-form"
import { EquipmentRecsEditor } from "./equipment-recs-editor"
import { MaterialsEditor } from "./materials-editor"
import { MotiveRecsEditor } from "./motive-recs-editor"

export default async function EditCharacterPage({ params }: PageProps<"/admin/characters/[id]">) {
  const { id } = await params
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound()
  const supabase = await createClient()

  const [character, motiveRecs, equipmentRecs, charMaterials, motives, sets, epiphanies, materials] = await Promise.all([
    supabase.from("characters").select("*").eq("id", id).maybeSingle(),
    supabase.from("character_motive_recs").select("*").eq("character_id", id).order("sort_order"),
    supabase.from("character_equipment_recs").select("*").eq("character_id", id).order("sort_order"),
    supabase.from("character_materials").select("*").eq("character_id", id).order("usage_type").order("stage_level"),
    supabase.from("motives").select("id, name_ko, identity, rarity, is_signature").order("rarity", { ascending: false }).order("name_ko"),
    supabase.from("equipment_sets").select("id, name_ko").order("name_ko"),
    supabase.from("epiphanies").select("id, name_ko").order("name_ko"),
    supabase.from("materials").select("id, name_ko, category").order("category").order("name_ko"),
  ])
  if (!character.data) notFound()
  const c = character.data

  return (
    <>
      <AdminPageHeader
        title={c.name_ko}
        description={`slug: ${c.slug} · 패치 ${c.patch_version}`}
        back={{ href: "/admin/characters", label: "캐릭터 목록" }}
        action={<StatusBadge status={c.status} publishAt={c.publish_at} />}
      />
      <Tabs defaultValue="basic">
        <TabsList className="mb-2 flex-wrap">
          <TabsTrigger value="basic">기본 정보</TabsTrigger>
          <TabsTrigger value="motives">동기 카드 추천 ({motiveRecs.data?.length ?? 0})</TabsTrigger>
          <TabsTrigger value="equipment">장비·계시 ({equipmentRecs.data?.length ?? 0})</TabsTrigger>
          <TabsTrigger value="materials">육성 재화 ({charMaterials.data?.length ?? 0})</TabsTrigger>
        </TabsList>
        <TabsContent value="basic">
          <CharacterForm key={c.updated_at} initial={c} />
        </TabsContent>
        <TabsContent value="motives">
          <MotiveRecsEditor characterId={c.id} characterIdentity={c.identity} recs={motiveRecs.data ?? []} motives={motives.data ?? []} />
        </TabsContent>
        <TabsContent value="equipment">
          <EquipmentRecsEditor characterId={c.id} recs={equipmentRecs.data ?? []} sets={sets.data ?? []} epiphanies={epiphanies.data ?? []} />
        </TabsContent>
        <TabsContent value="materials">
          <MaterialsEditor characterId={c.id} rows={charMaterials.data ?? []} materials={materials.data ?? []} />
        </TabsContent>
      </Tabs>
    </>
  )
}
