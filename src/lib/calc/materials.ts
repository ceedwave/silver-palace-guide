/** 육성 재화 & 활력 계산 (순수 함수). 레벨→돌파 단계 임계값은 가정(게임 확정 시 수정). */

/** 레벨이 이 값을 초과하려면 다음 돌파가 필요 (6단계) */
export const ASCENSION_LEVEL_CAPS = [20, 40, 50, 60, 70, 80] as const
export const MAX_LEVEL = 90

export function ascensionStageForLevel(level: number): number {
  return ASCENSION_LEVEL_CAPS.filter((cap) => level > cap).length
}

export type SkillKey = "basic" | "active" | "ult"
export type Levels = Record<SkillKey, number>

export type RosterInput = {
  characterId: string
  currentLevel: number
  targetLevel: number
  skillLevels: Levels
  targetSkills: Levels
}

export type MaterialCost = { character_id: string; material_id: string; usage_type: string; stage_level: number; quantity: number }
export type MaterialInfo = {
  id: string
  name_ko: string
  category: string
  stamina_cost: number | null
  avg_drop_per_run: number | null
  open_days: number[] | null
  farm_location: string | null
}

const SKILL_USAGE: Record<SkillKey, string> = { basic: "skill_basic", active: "skill_active", ult: "skill_ult" }

/** 한 캐릭터의 필요 재화 (현재 초과 ~ 목표 이하 구간) */
export function characterNeeds(input: RosterInput, costs: readonly MaterialCost[]): Map<string, number> {
  const need = new Map<string, number>()
  const add = (id: string, q: number) => need.set(id, (need.get(id) ?? 0) + q)
  const fromStage = ascensionStageForLevel(input.currentLevel)
  const toStage = ascensionStageForLevel(input.targetLevel)
  for (const c of costs) {
    if (c.character_id !== input.characterId) continue
    if (c.usage_type === "ascension") {
      if (c.stage_level > fromStage && c.stage_level <= toStage) add(c.material_id, c.quantity)
      continue
    }
    for (const key of Object.keys(SKILL_USAGE) as SkillKey[]) {
      if (c.usage_type === SKILL_USAGE[key] && c.stage_level > input.skillLevels[key] && c.stage_level <= input.targetSkills[key]) {
        add(c.material_id, c.quantity)
      }
    }
  }
  return need
}

export type ShortfallRow = {
  materialId: string
  need: number
  owned: number
  shortfall: number
  runs: number | null
  stamina: number | null
}

export function calcShortfall(
  roster: readonly RosterInput[],
  costs: readonly MaterialCost[],
  materials: readonly MaterialInfo[],
  owned: ReadonlyMap<string, number> | Record<string, number>,
): { rows: ShortfallRow[]; totalStamina: number } {
  const total = new Map<string, number>()
  for (const r of roster) for (const [id, q] of characterNeeds(r, costs)) total.set(id, (total.get(id) ?? 0) + q)
  const info = new Map(materials.map((m) => [m.id, m]))
  const own = (id: string) => (owned instanceof Map ? owned.get(id) : (owned as Record<string, number>)[id]) ?? 0

  const rows: ShortfallRow[] = []
  let totalStamina = 0
  for (const [id, need] of total) {
    const have = Math.max(0, own(id))
    const shortfall = Math.max(0, need - have)
    const m = info.get(id)
    const drop = m?.avg_drop_per_run ?? null
    const runs = shortfall > 0 && drop && drop > 0 ? Math.ceil(shortfall / drop) : shortfall > 0 ? null : 0
    const stamina = runs !== null && m?.stamina_cost ? runs * m.stamina_cost : runs === 0 ? 0 : null
    if (stamina) totalStamina += stamina
    rows.push({ materialId: id, need, owned: have, shortfall, runs, stamina })
  }
  rows.sort((a, b) => b.shortfall - a.shortfall || a.materialId.localeCompare(b.materialId))
  return { rows, totalStamina }
}
