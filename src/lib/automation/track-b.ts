import { detectChange, normalizeContent, sha256Hex } from "@/lib/automation/hash"
import { buildReviewEmbed, sendDiscord, type DiscordPayload, type DiscordResult } from "@/lib/automation/discord"
import { countEntries, type TrackBPayload } from "@/lib/automation/payload"
import { resolveExtraction } from "@/lib/automation/resolve"
import { MAX_LLM_INPUT_CHARS, MAX_SOURCE_BYTES, activeSources, type AutomationSource } from "@/lib/automation/sources"
import type { AutomationStore } from "@/lib/automation/store"

export type SourceOutcome = {
  sourceId: string
  status: "noop" | "pending_review" | "failed" | "skipped"
  runId?: string
  entries?: number
  rejected?: number
  error?: string
  discord?: DiscordResult
  dryRun?: boolean
}

export type TrackBDeps = {
  store: AutomationStore
  sources?: readonly AutomationSource[]
  /** 본문(원문 문자열) 가져오기 */
  fetchText: (url: string) => Promise<string>
  /** LLM 구조화 추출 — null이면 미설정 */
  extract: ((source: AutomationSource, text: string) => Promise<Record<string, unknown>>) | null
  model?: string | null
  notify?: (payload: DiscordPayload) => Promise<DiscordResult>
  siteUrl?: string | null
  dryRun?: boolean
}

/** 기본 fetch: 2MB 상한, 15초 타임아웃, 텍스트 계열만 */
export async function defaultFetchText(url: string, fetchImpl: typeof fetch = fetch): Promise<string> {
  const res = await fetchImpl(url, {
    headers: { "user-agent": "silver-palace-guide-bot/1.0 (+fan guide)", accept: "text/html,text/plain,application/json" },
    signal: AbortSignal.timeout(15_000),
    redirect: "follow",
  })
  if (!res.ok) throw new Error(`소스 응답 ${res.status}`)
  const type = res.headers.get("content-type") ?? ""
  if (type && !/(text|json|xml)/i.test(type)) throw new Error(`지원하지 않는 콘텐츠 형식: ${type}`)
  const len = Number(res.headers.get("content-length") ?? 0)
  if (len > MAX_SOURCE_BYTES) throw new Error("소스가 너무 큽니다.")
  const buf = await res.arrayBuffer()
  if (buf.byteLength > MAX_SOURCE_BYTES) throw new Error("소스가 너무 큽니다.")
  return new TextDecoder("utf-8").decode(buf)
}

/**
 * 트랙 B: 해시 변경 감지 → (변경 시에만) LLM 구조화 추출 → Zod 무결성 검증 → Diff → pending_review 적재 → Discord 알림.
 * 해시가 같으면 noop 기록 후 즉시 종료하므로 LLM 호출은 0회다.
 */
export async function runTrackB(deps: TrackBDeps): Promise<SourceOutcome[]> {
  const { store } = deps
  const sources = activeSources(deps.sources)
  const dryRun = deps.dryRun ?? false
  const out: SourceOutcome[] = []

  for (const source of sources) {
    const base = { sourceId: source.id, dryRun }
    const record = async (status: "noop" | "failed", payload: unknown, error?: string) => {
      if (dryRun) return undefined
      return store.insertRun({ job_type: "wiki_watcher", source_url: source.url, status, extracted_payload: payload, error_message: error ?? null })
    }

    let hash = ""
    try {
      const text = normalizeContent(await deps.fetchText(source.url))
      if (!text) throw new Error("본문이 비어 있습니다.")
      hash = sha256Hex(text)

      const change = detectChange(await store.latestSourceHash(source.url), hash)
      if (change === "noop") {
        const runId = await record("noop", { source_id: source.id, source_hash: hash })
        out.push({ ...base, status: "noop", runId })
        continue
      }

      if (!deps.extract) {
        // 키가 없으면 해시를 확정하지 않도록 failed로 기록 → 키 설정 후 다음 실행에서 재시도
        const msg = "GEMINI_API_KEY가 설정되지 않아 추출을 건너뛰었습니다."
        const runId = await record("failed", { source_id: source.id, source_hash: hash }, msg)
        out.push({ ...base, status: "failed", runId, error: msg })
        continue
      }

      const raw = await deps.extract(source, text.slice(0, MAX_LLM_INPUT_CHARS))
      const { tables, rejected } = await resolveExtraction(raw, source.tables, store)
      const payload: TrackBPayload = {
        version: 1,
        source_id: source.id,
        source_name: source.name,
        source_hash: hash,
        model: deps.model ?? null,
        tables,
        rejected,
      }
      const entries = countEntries(payload)

      if (entries === 0 && rejected.length > 0) {
        const msg = `검증을 통과한 항목이 없습니다 (거부 ${rejected.length}건): ${rejected[0].label} — ${rejected[0].errors[0] ?? ""}`
        const runId = await record("failed", { ...payload }, msg)
        out.push({ ...base, status: "failed", runId, rejected: rejected.length, error: msg })
        continue
      }
      if (entries === 0) {
        // 본문은 바뀌었지만 DB와 달라진 항목이 없음 → 해시만 확정
        const runId = await record("noop", { source_id: source.id, source_hash: hash, note: "본문 변경, 추출 변경 항목 없음" })
        out.push({ ...base, status: "noop", runId })
        continue
      }

      if (dryRun) {
        out.push({ ...base, status: "pending_review", entries, rejected: rejected.length })
        continue
      }
      const runId = await store.insertRun({ job_type: "wiki_watcher", source_url: source.url, status: "pending_review", extracted_payload: payload })
      const discord = deps.notify
        ? await deps.notify(buildReviewEmbed({ runId, payload, siteUrl: deps.siteUrl ?? null }))
        : await sendDiscord(undefined, buildReviewEmbed({ runId, payload, siteUrl: deps.siteUrl ?? null }))
      out.push({ ...base, status: "pending_review", runId, entries, rejected: rejected.length, discord })
    } catch (e) {
      const msg = e instanceof Error ? e.message : "알 수 없는 오류"
      let runId: string | undefined
      try {
        runId = await record("failed", { source_id: source.id, ...(hash ? { source_hash: hash } : {}) }, msg)
      } catch {
        /* 기록 실패는 결과에만 반영 */
      }
      out.push({ ...base, status: "failed", runId, error: msg })
    }
  }
  return out
}
