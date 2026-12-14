import { CATALYST_MAX_PER_SLOT, CATALYST_MAX_TOTAL_COST } from "@/lib/constants/game"

export type CatalystPlanInput = { slots: { slot: number; catalyst_ids: string[] }[] }

export type CatalystEvaluation = {
  totalCost: number
  slotCounts: Record<number, number>
  slotCosts: Record<number, number>
  missingIds: string[]
  errors: string[]
  ok: boolean
}

/**
 * 촉매 14코스트 규칙 평가 (클라이언트 실시간 게이지 + 서버 재검증 공용).
 * DB 트리거 validate_catalyst_plan()과 동일 규칙: 슬롯당 ≤ 3개, 전체 ≤ 14코스트, 존재하지 않는 촉매 금지, 중복 장착 시 코스트 중복 합산.
 */
export function evaluateCatalystPlan(
  plan: CatalystPlanInput,
  costById: ReadonlyMap<string, number> | Record<string, number>,
): CatalystEvaluation {
  const lookup = (id: string) =>
    costById instanceof Map ? costById.get(id) : (costById as Record<string, number>)[id]

  const slotCounts: Record<number, number> = {}
  const slotCosts: Record<number, number> = {}
  const missing = new Set<string>()
  const errors: string[] = []
  let totalCost = 0

  if (plan.slots.length > 4) errors.push("파티 슬롯은 최대 4개입니다.")

  for (const { slot, catalyst_ids } of plan.slots) {
    slotCounts[slot] = catalyst_ids.length
    let cost = 0
    for (const id of catalyst_ids) {
      const c = lookup(id)
      if (c === undefined) missing.add(id)
      else cost += c
    }
    slotCosts[slot] = cost
    totalCost += cost
    if (catalyst_ids.length > CATALYST_MAX_PER_SLOT) {
      errors.push(`${slot}번 슬롯: 촉매는 최대 ${CATALYST_MAX_PER_SLOT}개까지 장착할 수 있습니다.`)
    }
  }

  if (missing.size) errors.push("존재하지 않는 촉매 ID가 포함되어 있습니다.")
  if (totalCost > CATALYST_MAX_TOTAL_COST) {
    errors.push(`파티 전체 촉매 코스트는 ${CATALYST_MAX_TOTAL_COST}를 초과할 수 없습니다. (현재 ${totalCost})`)
  }

  return { totalCost, slotCounts, slotCosts, missingIds: [...missing], errors, ok: errors.length === 0 }
}
