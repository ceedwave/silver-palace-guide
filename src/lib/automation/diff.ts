/** 필드별 Diff 계산기 (순수 함수) */

export type FieldChange = { field: string; before: unknown; after: unknown }
export type RowDiff = { kind: "create" | "update" | "same"; changes: FieldChange[] }

/** 키 순서에 무관한 안정 직렬화 */
export function stableStringify(v: unknown): string {
  if (v === null || typeof v !== "object") return JSON.stringify(v ?? null)
  if (Array.isArray(v)) return `[${v.map(stableStringify).join(",")}]`
  const o = v as Record<string, unknown>
  return `{${Object.keys(o)
    .sort()
    .map((k) => `${JSON.stringify(k)}:${stableStringify(o[k])}`)
    .join(",")}}`
}

export const IGNORED_DIFF_FIELDS = new Set(["id", "created_at", "updated_at", "source_hash", "status", "publish_at"])

/** before가 null이면 신규(create). after의 필드 중 값이 달라진 것만 changes에 담는다. */
export function diffRow(
  before: Record<string, unknown> | null | undefined,
  after: Record<string, unknown>,
  ignore: ReadonlySet<string> = IGNORED_DIFF_FIELDS,
): RowDiff {
  if (!before) {
    const changes = Object.keys(after)
      .filter((k) => !ignore.has(k))
      .map((field) => ({ field, before: null, after: after[field] }))
    return { kind: "create", changes }
  }
  const changes: FieldChange[] = []
  for (const field of Object.keys(after)) {
    if (ignore.has(field)) continue
    if (stableStringify(before[field] ?? null) !== stableStringify(after[field] ?? null)) {
      changes.push({ field, before: before[field] ?? null, after: after[field] })
    }
  }
  return { kind: changes.length ? "update" : "same", changes }
}

/** 값을 한 줄 요약 문자열로 (Discord/목록용) */
export function previewValue(v: unknown, max = 80): string {
  const s = typeof v === "string" ? v : stableStringify(v)
  return s.length > max ? `${s.slice(0, max - 1)}…` : s
}

export type DiffSummary = { creates: number; updates: number; fields: number }
export function summarizeDiffs(diffs: readonly RowDiff[]): DiffSummary {
  return {
    creates: diffs.filter((d) => d.kind === "create").length,
    updates: diffs.filter((d) => d.kind === "update").length,
    fields: diffs.reduce((n, d) => n + (d.kind === "same" ? 0 : d.changes.length), 0),
  }
}
