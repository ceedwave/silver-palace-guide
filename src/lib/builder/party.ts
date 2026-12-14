/** 파티 매칭(내 박스)·시너지 집계 순수 로직 */

export type SlotMember = { slot: number; characterId: string; altIds: string[] }

export type SlotMatch = { slot: number; status: "owned" | "alt" | "missing"; usedId: string | null }

export function matchParty(members: readonly SlotMember[], owned: ReadonlySet<string>): { ok: boolean; slots: SlotMatch[]; usesAlt: boolean } {
  const slots = members.map((m): SlotMatch => {
    if (owned.has(m.characterId)) return { slot: m.slot, status: "owned", usedId: m.characterId }
    const alt = m.altIds.find((a) => owned.has(a))
    return alt ? { slot: m.slot, status: "alt", usedId: alt } : { slot: m.slot, status: "missing", usedId: null }
  })
  return {
    ok: slots.length > 0 && slots.every((s) => s.status !== "missing"),
    slots,
    usesAlt: slots.some((s) => s.status === "alt"),
  }
}

/** 활성 시너지 태그 집계: 슬롯 전체 촉매의 synergy_tags 개수 (2개 이상이면 활성) */
export function aggregateSynergy(
  slots: readonly { catalystIds: readonly string[] }[],
  tagsById: ReadonlyMap<string, readonly string[]> | Record<string, readonly string[]>,
): { tag: string; count: number; active: boolean }[] {
  const get = (id: string) => (tagsById instanceof Map ? tagsById.get(id) : (tagsById as Record<string, readonly string[]>)[id]) ?? []
  const counts = new Map<string, number>()
  for (const s of slots) for (const id of s.catalystIds) for (const t of get(id)) counts.set(t, (counts.get(t) ?? 0) + 1)
  return [...counts]
    .map(([tag, count]) => ({ tag, count, active: count >= 2 }))
    .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag, "ko"))
}

const ALPHABET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz"
export function makeShareCode(random: (n: number) => Uint8Array, length = 8): string {
  const bytes = random(length)
  let out = ""
  for (let i = 0; i < length; i++) out += ALPHABET[bytes[i] % ALPHABET.length]
  return out
}
export const SHARE_CODE_RE = /^[2-9A-HJ-NP-Za-km-z]{8}$/
