import "server-only"

import type { SupabaseClient } from "@supabase/supabase-js"

import type { Lookups } from "@/lib/automation/resolve"
import type { MasterTable } from "@/lib/validators/backup"
import type { Database, Json } from "@/types/database"

export type RunInsert = {
  job_type: "scheduled_publish" | "redeem_expire" | "wiki_watcher"
  source_url?: string | null
  status: "success" | "pending_review" | "failed" | "noop"
  extracted_payload?: unknown
  error_message?: string | null
}

export const PUBLISH_TABLES = ["characters", "motives", "party_presets", "story_cases"] as const
export type PublishTable = (typeof PUBLISH_TABLES)[number]

/** 트랙 A/B가 쓰는 DB 접근 (테스트에서 인메모리로 대체) */
export interface AutomationStore extends Lookups {
  latestSourceHash(url: string): Promise<string | null>
  insertRun(run: RunInsert): Promise<string>
  /** 마지막 예약 공개 점검 시각(없으면 null) */
  lastPublishCheck(): Promise<string | null>
  /** 만료된 활성 코드를 비활성화하고 코드 문자열 반환 */
  deactivateExpiredCodes(nowIso: string): Promise<string[]>
  /** (since, now] 구간에 공개 시각이 도래한 published 항목 */
  publishedBetween(table: PublishTable, sinceIso: string, nowIso: string): Promise<{ slug: string; publish_at: string }[]>
}

type Db = SupabaseClient<Database>

function fail(what: string, e: { message: string }): never {
  throw new Error(`[automation] ${what}: ${e.message}`)
}

export function createSupabaseStore(db: Db): AutomationStore {
  return {
    async latestSourceHash(url) {
      const { data, error } = await db
        .from("automation_runs")
        .select("extracted_payload")
        .eq("job_type", "wiki_watcher")
        .eq("source_url", url)
        .neq("status", "failed")
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle()
      if (error) fail("해시 조회", error)
      const p = data?.extracted_payload as { source_hash?: unknown } | null | undefined
      return typeof p?.source_hash === "string" ? p.source_hash : null
    },

    async insertRun(run) {
      const { data, error } = await db
        .from("automation_runs")
        .insert({
          job_type: run.job_type,
          source_url: run.source_url ?? null,
          status: run.status,
          extracted_payload: (run.extracted_payload ?? null) as Json | null,
          error_message: run.error_message ?? null,
        })
        .select("id")
        .single()
      if (error) fail("실행 기록", error)
      return data.id
    },

    async lastPublishCheck() {
      const { data, error } = await db
        .from("automation_runs")
        .select("extracted_payload")
        .eq("job_type", "scheduled_publish")
        .in("status", ["success", "noop"])
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle()
      if (error) fail("예약 공개 점검 시각 조회", error)
      const p = data?.extracted_payload as { checked_until?: unknown } | null | undefined
      return typeof p?.checked_until === "string" ? p.checked_until : null
    },

    async deactivateExpiredCodes(nowIso) {
      const { data, error } = await db
        .from("redeem_codes")
        .update({ is_active: false })
        .eq("is_active", true)
        .lt("expires_at", nowIso)
        .select("code")
      if (error) fail("만료 코드 정리", error)
      return (data ?? []).map((r) => r.code)
    },

    async publishedBetween(table, sinceIso, nowIso) {
      const { data, error } = await db
        .from(table)
        .select("slug, publish_at")
        .eq("status", "published")
        .gt("publish_at", sinceIso)
        .lte("publish_at", nowIso)
      if (error) fail(`${table} 예약 공개 조회`, error)
      return (data ?? []).map((r) => ({ slug: r.slug, publish_at: r.publish_at as string }))
    },

    async findExisting(table: MasterTable, field: string, values: string[]) {
      if (!values.length) return []
      const { data, error } = await db.from(table).select("*").in(field as never, values as never)
      if (error) fail(`${table} 기존 행 조회`, error)
      return (data ?? []) as unknown as Record<string, unknown>[]
    },

    async characterIdsBySlug(slugs) {
      const out = new Map<string, string>()
      if (!slugs.length) return out
      const { data, error } = await db.from("characters").select("id, slug").in("slug", slugs)
      if (error) fail("캐릭터 조회", error)
      for (const r of data ?? []) out.set(r.slug, r.id)
      return out
    },

    async catalystsBySlug(slugs) {
      const out = new Map<string, { id: string; cost: number }>()
      if (!slugs.length) return out
      const { data, error } = await db.from("catalysts").select("id, slug, cost").in("slug", slugs)
      if (error) fail("촉매 조회", error)
      for (const r of data ?? []) out.set(r.slug, { id: r.id, cost: r.cost })
      return out
    },

    async catalystCostsById(ids) {
      const out = new Map<string, number>()
      if (!ids.length) return out
      const { data, error } = await db.from("catalysts").select("id, cost").in("id", ids)
      if (error) fail("촉매 코스트 조회", error)
      for (const r of data ?? []) out.set(r.id, r.cost)
      return out
    },

    newId: () => crypto.randomUUID(),
  }
}
