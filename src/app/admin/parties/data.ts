import "server-only"

import { createClient } from "@/lib/supabase/server"

/** 파티 에디터 선택지 (캐릭터 · 촉매) */
export async function getPartyEditorOptions() {
  const supabase = await createClient()
  const [characters, catalysts] = await Promise.all([
    supabase.from("characters").select("id, name_ko, element, role, rarity").order("rarity", { ascending: false }).order("name_ko"),
    supabase.from("catalysts").select("id, name_ko, cost, element, synergy_tags").order("cost").order("name_ko"),
  ])
  return { characters: characters.data ?? [], catalysts: catalysts.data ?? [] }
}

export type PartyEditorOptions = Awaited<ReturnType<typeof getPartyEditorOptions>>
