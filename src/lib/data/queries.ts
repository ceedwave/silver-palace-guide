import "server-only"

import { cacheLife, cacheTag } from "next/cache"

import { createPublicClient } from "@/lib/data/public-client"
import { caseTag, characterTag, partyTag } from "@/lib/cache-tags"
import type {
  BannerRow,
  CatalystRow,
  CharacterEquipmentRecRow,
  CharacterMaterialRow,
  CharacterMotiveRecRow,
  CharacterRow,
  EpiphanyRow,
  EquipmentSetRow,
  GlossaryTermRow,
  MaterialRow,
  MotiveRow,
  PartyPresetRow,
  RedeemCodeRow,
  StoryCaseRow,
  StoryClueRow,
  StoryNodeRow,
} from "@/types/database"

/**
 * 공개 가이드북 조회 계층 — 모두 `"use cache"` + `cacheTag`(규약: src/lib/cache-tags.ts).
 * 쿠키를 읽지 않는 공개 클라이언트를 사용하며, 쿼리 오류는 throw해 빈 결과가 캐시되지 않게 한다.
 * Supabase 미설정(env 없음) 시에만 빈 결과를 반환한다.
 */

function fail(what: string, error: { message: string }): never {
  throw new Error(`[public-data] ${what} 조회 실패: ${error.message}`)
}

// ── 목록용 경량 타입 ──────────────────────────────────────────────
export type CharacterListItem = Pick<
  CharacterRow,
  | "id" | "slug" | "name_ko" | "name_en" | "aliases" | "rarity" | "element" | "role" | "identity"
  | "avatar_url" | "summary" | "combat_style" | "patch_version" | "base_stats"
>
const CHARACTER_LIST_COLS =
  "id, slug, name_ko, name_en, aliases, rarity, element, role, identity, avatar_url, summary, combat_style, patch_version, base_stats"

export type MotiveListItem = Omit<MotiveRow, "status" | "publish_at" | "external_key" | "source_hash" | "created_at">
export type PartyListItem = PartyPresetRow

export async function getCharacters(): Promise<CharacterListItem[]> {
  "use cache"
  cacheTag("characters")
  cacheLife("days")
  const db = createPublicClient()
  if (!db) return []
  const { data, error } = await db
    .from("characters")
    .select(CHARACTER_LIST_COLS)
    .order("rarity", { ascending: false })
    .order("name_ko")
  if (error) fail("characters", error)
  return data as CharacterListItem[]
}

export async function getMotives(): Promise<
  (MotiveRow & { recommendedBy: { slug: string; name_ko: string; tier: CharacterMotiveRecRow["rec_tier"] }[] })[]
> {
  "use cache"
  cacheTag("motives", "characters")
  cacheLife("days")
  const db = createPublicClient()
  if (!db) return []
  const [m, r, c] = await Promise.all([
    db.from("motives").select("*").order("rarity", { ascending: false }).order("name_ko"),
    db.from("character_motive_recs").select("character_id, motive_id, rec_tier, sort_order"),
    db.from("characters").select("id, slug, name_ko"),
  ])
  if (m.error) fail("motives", m.error)
  if (r.error) fail("character_motive_recs", r.error)
  if (c.error) fail("characters", c.error)
  const chars = new Map(c.data.map((x) => [x.id, x]))
  return m.data.map((motive) => ({
    ...motive,
    recommendedBy: r.data
      .filter((rec) => rec.motive_id === motive.id && chars.has(rec.character_id))
      .map((rec) => ({
        slug: chars.get(rec.character_id)!.slug,
        name_ko: chars.get(rec.character_id)!.name_ko,
        tier: rec.rec_tier,
      })),
  }))
}

export async function getGear(): Promise<{
  sets: EquipmentSetRow[]
  epiphanies: EpiphanyRow[]
  catalysts: CatalystRow[]
}> {
  "use cache"
  cacheTag("gear")
  cacheLife("days")
  const db = createPublicClient()
  if (!db) return { sets: [], epiphanies: [], catalysts: [] }
  const [s, e, c] = await Promise.all([
    db.from("equipment_sets").select("*").order("name_ko"),
    db.from("epiphanies").select("*").order("name_ko"),
    db.from("catalysts").select("*").order("cost").order("name_ko"),
  ])
  if (s.error) fail("equipment_sets", s.error)
  if (e.error) fail("epiphanies", e.error)
  if (c.error) fail("catalysts", c.error)
  return { sets: s.data, epiphanies: e.data, catalysts: c.data }
}

export async function getGlossary(): Promise<GlossaryTermRow[]> {
  "use cache"
  cacheTag("glossary")
  cacheLife("days")
  const db = createPublicClient()
  if (!db) return []
  const { data, error } = await db.from("glossary_terms").select("*").order("term_ko")
  if (error) fail("glossary_terms", error)
  return data
}

export async function getParties(): Promise<{
  parties: PartyPresetRow[]
  characters: Pick<CharacterListItem, "id" | "slug" | "name_ko" | "element" | "role" | "identity" | "rarity" | "avatar_url">[]
}> {
  "use cache"
  cacheTag("parties", "characters")
  cacheLife("days")
  const db = createPublicClient()
  if (!db) return { parties: [], characters: [] }
  const [p, c] = await Promise.all([
    db.from("party_presets").select("*").order("tier_type").order("title"),
    db.from("characters").select("id, slug, name_ko, element, role, identity, rarity, avatar_url"),
  ])
  if (p.error) fail("party_presets", p.error)
  if (c.error) fail("characters", c.error)
  return { parties: p.data, characters: c.data }
}

export async function getPartyDetail(slug: string): Promise<{
  party: PartyPresetRow
  characters: Pick<CharacterRow, "id" | "slug" | "name_ko" | "element" | "role" | "identity" | "rarity" | "avatar_url">[]
  catalysts: CatalystRow[]
} | null> {
  "use cache"
  cacheTag("parties", partyTag(slug), "characters", "gear")
  cacheLife("days")
  const db = createPublicClient()
  if (!db) return null
  const { data: party, error } = await db.from("party_presets").select("*").eq("slug", slug).maybeSingle()
  if (error) fail("party_presets", error)
  if (!party) return null
  const [c, k] = await Promise.all([
    db.from("characters").select("id, slug, name_ko, element, role, identity, rarity, avatar_url"),
    db.from("catalysts").select("*"),
  ])
  if (c.error) fail("characters", c.error)
  if (k.error) fail("catalysts", k.error)
  return { party, characters: c.data, catalysts: k.data }
}

export async function getCharacterDetail(slug: string): Promise<{
  character: CharacterRow
  motiveRecs: (CharacterMotiveRecRow & { motive: MotiveRow | null })[]
  equipmentRecs: (CharacterEquipmentRecRow & { set: EquipmentSetRow | null; epiphany: EpiphanyRow | null })[]
  materialRows: (CharacterMaterialRow & { material: MaterialRow | null })[]
  parties: PartyPresetRow[]
  roster: Pick<CharacterRow, "id" | "slug" | "name_ko" | "element" | "role" | "identity" | "rarity" | "avatar_url">[]
} | null> {
  "use cache"
  cacheTag(characterTag(slug), "characters", "motives", "materials", "gear", "parties")
  cacheLife("days")
  const db = createPublicClient()
  if (!db) return null
  const { data: character, error } = await db.from("characters").select("*").eq("slug", slug).maybeSingle()
  if (error) fail("characters", error)
  if (!character) return null

  const [recs, eq, mats, parties, roster, motives, sets, epis, materials] = await Promise.all([
    db.from("character_motive_recs").select("*").eq("character_id", character.id).order("sort_order"),
    db.from("character_equipment_recs").select("*").eq("character_id", character.id).order("sort_order"),
    db.from("character_materials").select("*").eq("character_id", character.id),
    db.from("party_presets").select("*").order("tier_type").order("title"),
    db.from("characters").select("id, slug, name_ko, element, role, identity, rarity, avatar_url"),
    db.from("motives").select("*"),
    db.from("equipment_sets").select("*"),
    db.from("epiphanies").select("*"),
    db.from("materials").select("*"),
  ])
  for (const [name, r] of Object.entries({ recs, eq, mats, parties, roster, motives, sets, epis, materials })) {
    if (r.error) fail(name, r.error)
  }
  const mMap = new Map(motives.data!.map((x) => [x.id, x]))
  const sMap = new Map(sets.data!.map((x) => [x.id, x]))
  const eMap = new Map(epis.data!.map((x) => [x.id, x]))
  const matMap = new Map(materials.data!.map((x) => [x.id, x]))
  return {
    character,
    motiveRecs: recs.data!.map((r) => ({ ...r, motive: mMap.get(r.motive_id) ?? null })),
    equipmentRecs: eq.data!.map((r) => ({
      ...r,
      set: r.equipment_set_id ? (sMap.get(r.equipment_set_id) ?? null) : null,
      epiphany: r.epiphany_id ? (eMap.get(r.epiphany_id) ?? null) : null,
    })),
    materialRows: mats.data!.map((r) => ({ ...r, material: matMap.get(r.material_id) ?? null })),
    parties: parties.data!,
    roster: roster.data!,
  }
}

export type HomeCode = Pick<RedeemCodeRow, "id" | "code" | "rewards" | "expires_at" | "source_url">
export type HomeBanner = Pick<BannerRow, "id" | "title" | "banner_type" | "banner_image_url" | "starts_at" | "ends_at"> & {
  featured: { slug: string; name: string; kind: "character" | "motive"; element?: CharacterRow["element"]; identity: CharacterRow["identity"]; role?: CharacterRow["role"]; rarity: number; image: string | null }[]
}

/**
 * 홈 데이터. 만료·진행 판정은 클라이언트 시계로 하므로 캐시에는 원본 시각을 그대로 담고 짧게(5분) 갱신한다.
 */
export async function getHomeData(): Promise<{ codes: HomeCode[]; banners: HomeBanner[]; patchVersion: string | null }> {
  "use cache"
  cacheTag("home", "codes", "banners", "characters", "motives")
  cacheLife({ stale: 60, revalidate: 300, expire: 3600 })
  const db = createPublicClient()
  if (!db) return { codes: [], banners: [], patchVersion: null }
  const nowIso = new Date().toISOString()
  const [codes, banners, chars, motives] = await Promise.all([
    db
      .from("redeem_codes")
      .select("id, code, rewards, expires_at, source_url")
      .eq("is_active", true)
      .or(`expires_at.is.null,expires_at.gt.${nowIso}`)
      .order("expires_at", { ascending: true, nullsFirst: false }),
    db.from("banners").select("*").gt("ends_at", nowIso).order("starts_at"),
    db.from("characters").select("id, slug, name_ko, element, role, identity, rarity, avatar_url, patch_version"),
    db.from("motives").select("id, slug, name_ko, identity, rarity, icon_url, patch_version"),
  ])
  if (codes.error) fail("redeem_codes", codes.error)
  if (banners.error) fail("banners", banners.error)
  if (chars.error) fail("characters", chars.error)
  if (motives.error) fail("motives", motives.error)

  const cMap = new Map(chars.data.map((c) => [c.id, c]))
  const mMap = new Map(motives.data.map((m) => [m.id, m]))
  const versions = [...chars.data, ...motives.data].map((x) => x.patch_version)
  const patchVersion = versions.sort((a, b) => b.localeCompare(a, undefined, { numeric: true }))[0] ?? null

  return {
    codes: codes.data,
    patchVersion,
    banners: banners.data.map((b) => ({
      id: b.id,
      title: b.title,
      banner_type: b.banner_type,
      banner_image_url: b.banner_image_url,
      starts_at: b.starts_at,
      ends_at: b.ends_at,
      featured: b.featured_ids.flatMap((id): HomeBanner["featured"] => {
        const c = cMap.get(id)
        if (c && b.banner_type !== "motive")
          return [{ slug: c.slug, name: c.name_ko, kind: "character", element: c.element, identity: c.identity, role: c.role, rarity: c.rarity, image: c.avatar_url }]
        const m = mMap.get(id)
        if (m) return [{ slug: m.slug, name: m.name_ko, kind: "motive", identity: m.identity, rarity: m.rarity, image: m.icon_url }]
        return []
      }),
    })),
  }
}

export type SearchEntry = {
  kind: "character" | "motive" | "party" | "term"
  title: string
  sub: string
  href: string
  keys: string[]
}

/** ⌘K 통합 검색용 경량 인덱스 */
export async function getSearchIndex(): Promise<SearchEntry[]> {
  "use cache"
  cacheTag("characters", "motives", "parties", "glossary")
  cacheLife("days")
  const db = createPublicClient()
  if (!db) return []
  const [c, m, p, g] = await Promise.all([
    db.from("characters").select("slug, name_ko, name_en, aliases, element, role"),
    db.from("motives").select("slug, name_ko, name_en, aliases, identity"),
    db.from("party_presets").select("slug, title, tags"),
    db.from("glossary_terms").select("term_ko, term_en, short_desc"),
  ])
  if (c.error) fail("characters", c.error)
  if (m.error) fail("motives", m.error)
  if (p.error) fail("party_presets", p.error)
  if (g.error) fail("glossary_terms", g.error)
  return [
    ...c.data.map((x) => ({
      kind: "character" as const, title: x.name_ko, sub: x.name_en ?? "", href: `/characters/${x.slug}`,
      keys: [x.name_ko, x.name_en ?? "", ...x.aliases],
    })),
    ...m.data.map((x) => ({
      kind: "motive" as const, title: x.name_ko, sub: x.name_en ?? "", href: `/motives#${x.slug}`,
      keys: [x.name_ko, x.name_en ?? "", ...x.aliases],
    })),
    ...p.data.map((x) => ({
      kind: "party" as const, title: x.title, sub: x.tags.join(" · "), href: `/parties/${x.slug}`,
      keys: [x.title, ...x.tags],
    })),
    ...g.data.map((x) => ({
      kind: "term" as const, title: x.term_ko, sub: x.short_desc, href: `/guides#term-${encodeURIComponent(x.term_ko)}`,
      keys: [x.term_ko, x.term_en ?? ""],
    })),
  ]
}

// ── Phase 4: 추리 수첩 · 계산기 ────────────────────────────────────
export type CaseListItem = Pick<
  StoryCaseRow,
  "id" | "slug" | "chapter_code" | "title" | "case_type" | "summary" | "cover_image_url" | "default_spoiler" | "sort_order" | "patch_version"
> & { node_count: number; ending_count: number; clue_count: number }

export async function getCases(): Promise<CaseListItem[]> {
  "use cache"
  cacheTag("cases")
  cacheLife("days")
  const db = createPublicClient()
  if (!db) return []
  const [c, n, k] = await Promise.all([
    db
      .from("story_cases")
      .select("id, slug, chapter_code, title, case_type, summary, cover_image_url, default_spoiler, sort_order, patch_version")
      .order("sort_order")
      .order("chapter_code"),
    db.from("story_nodes").select("case_id, node_type"),
    db.from("story_clues").select("case_id"),
  ])
  if (c.error) fail("story_cases", c.error)
  if (n.error) fail("story_nodes", n.error)
  if (k.error) fail("story_clues", k.error)
  return c.data.map((x) => ({
    ...(x as Omit<CaseListItem, "node_count" | "ending_count" | "clue_count">),
    node_count: n.data.filter((y) => y.case_id === x.id).length,
    ending_count: n.data.filter((y) => y.case_id === x.id && y.node_type === "ending").length,
    clue_count: k.data.filter((y) => y.case_id === x.id).length,
  }))
}

export async function getCaseDetail(slug: string): Promise<{
  case: StoryCaseRow
  nodes: StoryNodeRow[]
  clues: StoryClueRow[]
} | null> {
  "use cache"
  cacheTag("cases", caseTag(slug))
  cacheLife("days")
  const db = createPublicClient()
  if (!db) return null
  const { data: c, error } = await db.from("story_cases").select("*").eq("slug", slug).maybeSingle()
  if (error) fail("story_cases", error)
  if (!c) return null
  const [n, k] = await Promise.all([
    db.from("story_nodes").select("*").eq("case_id", c.id).order("sort_order"),
    db.from("story_clues").select("*").eq("case_id", c.id).order("sort_order"),
  ])
  if (n.error) fail("story_nodes", n.error)
  if (k.error) fail("story_clues", k.error)
  return { case: c, nodes: n.data, clues: k.data }
}

/** 내 박스·계산기: 캐릭터 목록 + 재화 + 캐릭터별 육성 소모량 */
export async function getCalcData(): Promise<{
  characters: CharacterListItem[]
  materials: MaterialRow[]
  costs: Pick<CharacterMaterialRow, "character_id" | "material_id" | "usage_type" | "stage_level" | "quantity">[]
}> {
  "use cache"
  cacheTag("characters", "materials")
  cacheLife("days")
  const db = createPublicClient()
  if (!db) return { characters: [], materials: [], costs: [] }
  const [c, m, cm] = await Promise.all([
    db.from("characters").select(CHARACTER_LIST_COLS).order("rarity", { ascending: false }).order("name_ko"),
    db.from("materials").select("*").order("category").order("name_ko"),
    db.from("character_materials").select("character_id, material_id, usage_type, stage_level, quantity"),
  ])
  if (c.error) fail("characters", c.error)
  if (m.error) fail("materials", m.error)
  if (cm.error) fail("character_materials", cm.error)
  return { characters: c.data as CharacterListItem[], materials: m.data, costs: cm.data }
}

// ── Phase 4: 촉매 빌더 공유 ───────────────────────────────────────
export type SharedBuild = {
  title: string
  members: PartyMemberJson
  catalyst_plan: PartyMemberJson
  updated_at: string
}
type PartyMemberJson = import("@/types/database").Json

/**
 * 공개 공유 빌드(user_party_builds.is_public=true). 사용자 생성 데이터이므로 짧게만 캐시한다.
 * 비공개/없음은 RLS 때문에 null이며, 공개 전환 후 최대 약 30초 안에 반영된다.
 */
export async function getSharedBuild(shareCode: string): Promise<{
  build: SharedBuild
  characters: Pick<CharacterRow, "id" | "slug" | "name_ko" | "element" | "role" | "identity" | "rarity" | "avatar_url">[]
  catalysts: CatalystRow[]
} | null> {
  "use cache"
  cacheTag("characters", "gear")
  cacheLife({ stale: 15, revalidate: 30, expire: 300 })
  const db = createPublicClient()
  if (!db) return null
  const { data: b, error } = await db
    .from("user_party_builds")
    .select("title, members, catalyst_plan, updated_at")
    .eq("share_code", shareCode)
    .eq("is_public", true)
    .maybeSingle()
  if (error) fail("user_party_builds", error)
  if (!b) return null
  const [c, k] = await Promise.all([
    db.from("characters").select("id, slug, name_ko, element, role, identity, rarity, avatar_url"),
    db.from("catalysts").select("*"),
  ])
  if (c.error) fail("characters", c.error)
  if (k.error) fail("catalysts", k.error)
  return { build: b as SharedBuild, characters: c.data, catalysts: k.data }
}
