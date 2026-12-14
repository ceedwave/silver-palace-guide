/**
 * Supabase DB 타입 — docs/db_schema.md 및 supabase/migrations 기준 수동 작성본.
 * Supabase 프로젝트 연결 후 `npx supabase gen types typescript --project-id <id> > src/types/database.ts`로 교체한다.
 */

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type ContentStatus = "draft" | "pending_review" | "published" | "archived"
export type UserRole = "user" | "admin"
export type ReactorElement = "fulmen" | "ignis" | "glacies" | "gravitas" | "radiatio" | "alba" | "ferrugo"
export type CombatRole = "dps" | "suppressor" | "support" | "healer"
export type IdentityType = "hero" | "guardian" | "outlaw" | "savior" | "victim" | "witness"
export type PartyTierType = "biS" | "alternative" | "budget"
export type ReportStatus = "open" | "in_progress" | "resolved" | "dismissed"
export type StoryCaseType = "main" | "side" | "character" | "event"
export type StoryNodeType = "scene" | "choice" | "deduction" | "ending"
export type ClueType = "evidence" | "testimony" | "document" | "suspect"

/** Row 타입에서 Insert/Update 타입을 파생한다. Req = DB 기본값이 없는 필수 컬럼 */
type TableDef<Row, Req extends keyof Row> = {
  Row: Row
  Insert: Partial<Row> & Pick<Row, Req>
  Update: Partial<Row>
  Relationships: []
}

type Timestamps = { created_at: string; updated_at: string }
type PublishMeta = {
  status: ContentStatus
  publish_at: string | null
  patch_version: string
  external_key: string | null
  source_hash: string | null
}

export type CharacterRow = Timestamps &
  PublishMeta & {
    id: string
    slug: string
    name_ko: string
    name_en: string | null
    aliases: string[]
    rarity: number
    element: ReactorElement
    role: CombatRole
    combat_style: string | null
    identity: IdentityType
    avatar_url: string | null
    splash_url: string | null
    summary: string | null
    base_stats: Json
    skills: Json
    synergy_guide: Json
    constellations: Json
    pull_priority_tip: string | null
  }

export type MotiveRow = Timestamps &
  PublishMeta & {
    id: string
    slug: string
    name_ko: string
    name_en: string | null
    aliases: string[]
    rarity: number
    identity: IdentityType
    is_signature: boolean
    icon_url: string | null
    base_stats: Json
    passive_name: string | null
    passive_desc: string | null
    obtain_source: string | null
  }

export type CharacterMotiveRecRow = {
  id: string
  character_id: string
  motive_id: string
  rec_tier: "signature" | "best_alt" | "budget"
  efficiency_pct: number
  refinement_note: string | null
  comment: string | null
  sort_order: number
}

export type MaterialRow = Timestamps & {
  id: string
  slug: string
  name_ko: string
  aliases: string[]
  category: string
  rarity: number
  icon_url: string | null
  farm_location: string | null
  stamina_cost: number | null
  avg_drop_per_run: number | null
  open_days: number[] | null
  external_key: string | null
}

export type CharacterMaterialRow = {
  id: string
  character_id: string
  material_id: string
  usage_type: "ascension" | "skill_basic" | "skill_active" | "skill_ult" | "skill_passive"
  stage_level: number
  quantity: number
}

export type EquipmentSetRow = Timestamps & {
  id: string
  slug: string
  name_ko: string
  icon_url: string | null
  set_bonus_2pc: string | null
  set_bonus_4pc: string
  fixed_stats_info: Json
  farm_location: string | null
  status: ContentStatus
  external_key: string | null
}

export type EpiphanyRow = Timestamps & {
  id: string
  slug: string
  name_ko: string
  icon_url: string | null
  unique_passive: string
  recommended_subs: string[]
  obtain_source: string | null
  status: ContentStatus
  external_key: string | null
}

export type CatalystRow = Timestamps & {
  id: string
  slug: string
  name_ko: string
  aliases: string[]
  icon_url: string | null
  cost: number
  element: ReactorElement | null
  synergy_tags: string[]
  effect_desc: string
  status: ContentStatus
  external_key: string | null
}

export type CharacterEquipmentRecRow = {
  id: string
  character_id: string
  equipment_set_id: string | null
  epiphany_id: string | null
  priority_stats: string[]
  comment: string | null
  sort_order: number
}

export type PartyPresetRow = Timestamps &
  PublishMeta & {
    id: string
    slug: string
    title: string
    tier_type: PartyTierType
    main_element: ReactorElement | null
    tags: string[]
    members: Json
    catalyst_plan: Json
    rotation_timeline: Json
    pros: string[]
    cons: string[]
    summary: string | null
  }

export type RedeemCodeRow = Timestamps & {
  id: string
  code: string
  rewards: string
  expires_at: string | null
  is_active: boolean
  source_url: string | null
}

export type BannerRow = {
  id: string
  title: string
  banner_type: "character" | "motive" | "beginner" | "standard"
  featured_ids: string[]
  banner_image_url: string | null
  starts_at: string
  ends_at: string
  patch_version: string
  created_at: string
}

export type GlossaryTermRow = {
  id: string
  term_ko: string
  term_en: string | null
  short_desc: string
  detail_desc: string | null
  category: string
}

export type StoryCaseRow = Timestamps &
  PublishMeta & {
    id: string
    slug: string
    chapter_code: string
    title: string
    case_type: StoryCaseType
    summary: string | null
    cover_image_url: string | null
    default_spoiler: boolean
    sort_order: number
  }

export type StoryNodeRow = Timestamps & {
  id: string
  case_id: string
  parent_node_id: string | null
  node_type: StoryNodeType
  title: string
  choice_label: string | null
  required_clue_ids: string[]
  outcome_summary: string | null
  reward_note: string | null
  is_missable: boolean
  is_spoiler: boolean
  layout_meta: Json
  sort_order: number
}

export type StoryClueRow = Timestamps & {
  id: string
  case_id: string
  title: string
  clue_type: ClueType
  location_hint: string | null
  description: string
  linked_node_ids: string[]
  icon_url: string | null
  is_spoiler: boolean
  sort_order: number
}

export type ProfileRow = Timestamps & {
  id: string
  role: UserRole
  auth_provider: string
  naver_id: string | null
  display_name: string | null
  avatar_url: string | null
  preferences: Json
}

export type UserRosterRow = {
  user_id: string
  character_id: string
  owned: boolean
  constellation: number
  current_level: number
  target_level: number
  skill_levels: Json
  target_skills: Json
  equipped_motive_id: string | null
  updated_at: string
}

export type UserMaterialRow = {
  user_id: string
  material_id: string
  owned_quantity: number
  updated_at: string
}

export type UserPartyBuildRow = {
  id: string
  user_id: string
  share_code: string
  title: string
  members: Json
  catalyst_plan: Json
  is_public: boolean
  updated_at: string
}

export type UserChecklistRow = {
  user_id: string
  checklist_key: string
  completed: boolean
  reset_bucket: string | null
  updated_at: string
}

export type UserStoryNodeStateRow = {
  user_id: string
  node_id: string
  case_id: string
  state: "selected" | "visited" | "completed"
  updated_at: string
}

export type UserClueStateRow = {
  user_id: string
  clue_id: string
  case_id: string
  collected: boolean
  suspect_tag: string | null
  personal_note: string | null
  updated_at: string
}

export type UserCaseNoteRow = {
  user_id: string
  case_id: string
  hypothesis_md: string
  spoiler_unlocked: boolean
  updated_at: string
}

export type UserCustomCaseRow = Timestamps & {
  id: string
  user_id: string
  title: string
  chapter_tag: string | null
  nodes_json: Json
  edges_json: Json
  clues_json: Json
  hypothesis_md: string
}

export type IssueReportRow = {
  id: string
  user_id: string | null
  entity_type: string
  entity_id: string | null
  message: string
  status: ReportStatus
  admin_note: string | null
  created_at: string
}

export type AutomationRunRow = {
  id: string
  job_type: string
  source_url: string | null
  status: "success" | "pending_review" | "failed" | "noop"
  extracted_payload: Json | null
  error_message: string | null
  created_at: string
}

export type Database = {
  public: {
    Tables: {
      characters: TableDef<CharacterRow, "slug" | "name_ko" | "rarity" | "element" | "role" | "identity">
      motives: TableDef<MotiveRow, "slug" | "name_ko" | "rarity" | "identity">
      character_motive_recs: TableDef<CharacterMotiveRecRow, "character_id" | "motive_id" | "rec_tier" | "efficiency_pct">
      materials: TableDef<MaterialRow, "slug" | "name_ko" | "category">
      character_materials: TableDef<CharacterMaterialRow, "character_id" | "material_id" | "usage_type" | "stage_level" | "quantity">
      equipment_sets: TableDef<EquipmentSetRow, "slug" | "name_ko" | "set_bonus_4pc">
      epiphanies: TableDef<EpiphanyRow, "slug" | "name_ko" | "unique_passive">
      catalysts: TableDef<CatalystRow, "slug" | "name_ko" | "cost" | "effect_desc">
      character_equipment_recs: TableDef<CharacterEquipmentRecRow, "character_id">
      party_presets: TableDef<PartyPresetRow, "slug" | "title" | "tier_type" | "members">
      redeem_codes: TableDef<RedeemCodeRow, "code" | "rewards">
      banners: TableDef<BannerRow, "title" | "banner_type" | "starts_at" | "ends_at">
      glossary_terms: TableDef<GlossaryTermRow, "term_ko" | "short_desc">
      story_cases: TableDef<StoryCaseRow, "slug" | "chapter_code" | "title">
      story_nodes: TableDef<StoryNodeRow, "case_id" | "node_type" | "title">
      story_clues: TableDef<StoryClueRow, "case_id" | "title" | "clue_type" | "description">
      profiles: TableDef<ProfileRow, "id">
      user_roster: TableDef<UserRosterRow, "user_id" | "character_id">
      user_materials: TableDef<UserMaterialRow, "user_id" | "material_id">
      user_party_builds: TableDef<UserPartyBuildRow, "user_id" | "share_code" | "title" | "members" | "catalyst_plan">
      user_checklists: TableDef<UserChecklistRow, "user_id" | "checklist_key">
      user_story_node_states: TableDef<UserStoryNodeStateRow, "user_id" | "node_id" | "case_id" | "state">
      user_clue_states: TableDef<UserClueStateRow, "user_id" | "clue_id" | "case_id">
      user_case_notes: TableDef<UserCaseNoteRow, "user_id" | "case_id">
      user_custom_cases: TableDef<UserCustomCaseRow, "user_id" | "title">
      issue_reports: TableDef<IssueReportRow, "entity_type" | "message">
      automation_runs: TableDef<AutomationRunRow, "job_type" | "status">
    }
    Views: { [_ in never]: never }
    Functions: {
      is_admin: { Args: Record<string, never>; Returns: boolean }
    }
    Enums: {
      content_status: ContentStatus
      user_role: UserRole
      reactor_element: ReactorElement
      combat_role: CombatRole
      identity_type: IdentityType
      party_tier_type: PartyTierType
      report_status: ReportStatus
      story_case_type: StoryCaseType
      story_node_type: StoryNodeType
      clue_type: ClueType
    }
    CompositeTypes: { [_ in never]: never }
  }
}
