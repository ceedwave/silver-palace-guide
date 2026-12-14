import { caseTag, characterTag, partyTag } from "@/lib/cache-tags"

type Row = Record<string, unknown>

/** 마스터 테이블 변경 시 무효화할 공개 캐시 태그 (src/lib/cache-tags.ts 규약) */
export function tagsForTable(table: string, rows: readonly Row[] = []): string[] {
  const slugs = rows.map((r) => r.slug).filter((s): s is string => typeof s === "string")
  const t = new Set<string>()
  switch (table) {
    case "characters":
      t.add("characters").add("home")
      slugs.forEach((s) => t.add(characterTag(s)))
      break
    case "motives":
    case "character_motive_recs":
      t.add("motives").add("characters").add("home")
      break
    case "materials":
    case "character_materials":
      t.add("materials").add("characters")
      break
    case "equipment_sets":
    case "epiphanies":
    case "catalysts":
    case "character_equipment_recs":
      t.add("gear").add("characters").add("parties")
      break
    case "party_presets":
      t.add("parties")
      slugs.forEach((s) => t.add(partyTag(s)))
      break
    case "story_cases":
      t.add("cases")
      slugs.forEach((s) => t.add(caseTag(s)))
      break
    case "story_nodes":
    case "story_clues":
      t.add("cases")
      break
    case "redeem_codes":
      t.add("codes").add("home")
      break
    case "banners":
      t.add("banners").add("home")
      break
    case "glossary_terms":
      t.add("glossary")
      break
  }
  return [...t]
}

export function tagsForTables(tables: Record<string, readonly Row[]>): string[] {
  const all = new Set<string>()
  for (const [table, rows] of Object.entries(tables)) tagsForTable(table, rows).forEach((x) => all.add(x))
  return [...all]
}
