import type { AutomationStore, PublishTable } from "@/lib/automation/store"
import { tagsForTable } from "@/lib/automation/tags"

export type TrackAResult = {
  expiredCodes: string[]
  published: { table: string; slug: string; publish_at: string }[]
  tags: string[]
  checkedUntil: string
  dryRun: boolean
}

export type TrackADeps = {
  store: AutomationStore
  /** 캐시 태그 즉시 만료 (route에서 revalidateTag(tag, { expire: 0 })) */
  revalidate: (tag: string) => void
  now?: () => Date
  dryRun?: boolean
}

const DEFAULT_LOOKBACK_MS = 24 * 3_600_000
const PUBLISH_TABLES: PublishTable[] = ["characters", "motives", "party_presets", "story_cases"]

/**
 * 트랙 A (100% 무인):
 *  1) 만료된 활성 리딤코드를 비활성화하고 codes/home 캐시 무효화
 *  2) 지난 점검 이후 공개 시각이 도래한 published 항목의 관련 태그 무효화
 *     (RLS는 시각 도래 즉시 공개를 허용하지만 이미 캐시된 페이지는 이 단계에서 갱신된다)
 * 점검 시각은 automation_runs(scheduled_publish).extracted_payload.checked_until에 저장해 중복 무효화를 막는다.
 */
export async function runTrackA(deps: TrackADeps): Promise<TrackAResult> {
  const { store } = deps
  const now = (deps.now ?? (() => new Date()))()
  const nowIso = now.toISOString()
  const dryRun = deps.dryRun ?? false
  const tags = new Set<string>()

  // 1) 만료 코드
  let expiredCodes: string[] = []
  if (!dryRun) {
    expiredCodes = await store.deactivateExpiredCodes(nowIso)
    if (expiredCodes.length) tagsForTable("redeem_codes").forEach((t) => tags.add(t))
  }

  // 2) 예약 공개 도래분
  const since = (await store.lastPublishCheck()) ?? new Date(now.getTime() - DEFAULT_LOOKBACK_MS).toISOString()
  const published: TrackAResult["published"] = []
  for (const table of PUBLISH_TABLES) {
    const rows = await store.publishedBetween(table, since, nowIso)
    if (!rows.length) continue
    rows.forEach((r) => published.push({ table, slug: r.slug, publish_at: r.publish_at }))
    tagsForTable(table, rows.map((r) => ({ slug: r.slug }))).forEach((t) => tags.add(t))
    tags.add("home")
  }

  if (!dryRun) for (const tag of tags) deps.revalidate(tag)

  const result: TrackAResult = { expiredCodes, published, tags: [...tags], checkedUntil: nowIso, dryRun }
  if (!dryRun) {
    const changed = expiredCodes.length > 0 || published.length > 0
    await store.insertRun({
      job_type: "scheduled_publish",
      status: changed ? "success" : "noop",
      extracted_payload: { checked_until: nowIso, expired_codes: expiredCodes, tags: result.tags, items: published },
    })
  }
  return result
}
