import type { Json } from "@/types/database"

/** JSON 컬럼은 어드민이 자유 편집하므로 느슨하게, 실패 시 안전한 기본값으로 파싱한다. */

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v)
const str = (v: unknown): string | null => (typeof v === "string" && v.trim() ? v : null)
const num = (v: unknown): number | null => (typeof v === "number" && Number.isFinite(v) ? v : null)
const arr = (v: unknown): unknown[] => (Array.isArray(v) ? v : [])

export type Skill = { key: string; name: string; type: string | null; desc: string | null; priority: number | null }
export function parseSkills(json: Json): Skill[] {
  return arr(json)
    .filter(isObj)
    .map((s, i) => ({
      key: str(s.key) ?? `skill-${i}`,
      name: str(s.name) ?? "이름 없음",
      type: str(s.type),
      desc: str(s.desc),
      priority: num(s.priority),
    }))
}

export type Synergy = { quickSwap: string | null; reactorCombo: string | null; execution: string | null; trigger: string | null }
export function parseSynergy(json: Json): Synergy {
  const o = isObj(json) ? json : {}
  return {
    quickSwap: str(o.quick_swap_tip),
    reactorCombo: str(o.reactor_combo),
    execution: str(o.execution_tip),
    trigger: str(o.trigger_conditions),
  }
}

export type Constellation = { rank: number; name: string; effect: string | null; rating: string | null; comment: string | null }
export function parseConstellations(json: Json): Constellation[] {
  return arr(json)
    .filter(isObj)
    .map((c, i) => ({
      rank: num(c.rank) ?? i,
      name: str(c.name) ?? `${num(c.rank) ?? i}돌파`,
      effect: str(c.effect),
      rating: str(c.value_rating),
      comment: str(c.comment),
    }))
    .sort((a, b) => a.rank - b.rank)
}

export function parseBaseStats(json: Json): [string, string][] {
  if (!isObj(json)) return []
  return Object.entries(json)
    .filter(([, v]) => typeof v === "string" || typeof v === "number")
    .map(([k, v]) => [k, String(v)])
}

export type PartyMember = { slot: number; characterId: string; roleLabel: string | null; altIds: string[]; altNote: string | null }
export function parseMembers(json: Json): PartyMember[] {
  return arr(json)
    .filter(isObj)
    .map((m, i) => ({
      slot: num(m.slot) ?? i + 1,
      characterId: str(m.character_id) ?? "",
      roleLabel: str(m.role_label),
      altIds: arr(m.alt_character_ids).filter((x): x is string => typeof x === "string"),
      altNote: str(m.alt_note),
    }))
    .filter((m) => m.characterId)
    .sort((a, b) => a.slot - b.slot)
}

export type RotationStep = { step: number; characterId: string | null; action: string; note: string | null; durationSec: number | null }
export function parseRotation(json: Json): RotationStep[] {
  return arr(json)
    .filter(isObj)
    .map((r, i) => ({
      step: num(r.step) ?? i + 1,
      characterId: str(r.character_id),
      action: str(r.action) ?? "",
      note: str(r.trigger_note),
      durationSec: num(r.duration_sec),
    }))
    .sort((a, b) => a.step - b.step)
}

export type CatalystSlot = { slot: number; catalystIds: string[] }
export function parseCatalystPlan(json: Json): { totalCost: number | null; slots: CatalystSlot[] } {
  const o = isObj(json) ? json : {}
  return {
    totalCost: num(o.total_cost),
    slots: arr(o.slots)
      .filter(isObj)
      .map((s, i) => ({
        slot: num(s.slot) ?? i + 1,
        catalystIds: arr(s.catalyst_ids).filter((x): x is string => typeof x === "string"),
      }))
      .sort((a, b) => a.slot - b.slot),
  }
}

/** base_stats.tier (SS / S / A+ …) — 목록 카드·상세 히어로의 메탈릭 티어 배지용 */
export function parseTier(json: Json | undefined): string | null {
  if (!isObj(json)) return null
  const t = str(json.tier)
  return t ? t.trim().toUpperCase() : null
}
