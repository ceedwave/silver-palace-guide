import { extractWithGemini, readGeminiConfig } from "@/lib/automation/gemini"
import { buildReviewEmbed, sendDiscord } from "@/lib/automation/discord"
import type { AutomationStore } from "@/lib/automation/store"
import { runTrackA, type TrackAResult } from "@/lib/automation/track-a"
import { defaultFetchText, runTrackB, type SourceOutcome } from "@/lib/automation/track-b"

export const AUTOMATION_MODES = ["scheduled", "watch", "all"] as const
export type AutomationMode = (typeof AUTOMATION_MODES)[number]

export type RunOptions = {
  mode: AutomationMode
  dryRun?: boolean
  store: AutomationStore
  revalidate: (tag: string) => void
  env?: Record<string, string | undefined>
  siteUrl?: string | null
}

export type RunResult = { mode: AutomationMode; dryRun: boolean; trackA?: TrackAResult | { error: string }; trackB?: SourceOutcome[] | { error: string } }

/** 모드별 실행. 각 트랙의 예외는 다른 트랙을 막지 않도록 격리한다. */
export async function runAutomation(opts: RunOptions): Promise<RunResult> {
  const env = opts.env ?? process.env
  const dryRun = opts.dryRun === true || env.AUTOMATION_DRY_RUN === "true"
  const result: RunResult = { mode: opts.mode, dryRun }

  if (opts.mode === "scheduled" || opts.mode === "all") {
    try {
      result.trackA = await runTrackA({ store: opts.store, revalidate: opts.revalidate, dryRun })
    } catch (e) {
      const error = e instanceof Error ? e.message : "트랙 A 실패"
      result.trackA = { error }
      if (!dryRun) await opts.store.insertRun({ job_type: "scheduled_publish", status: "failed", error_message: error }).catch(() => undefined)
    }
  }

  if (opts.mode === "watch" || opts.mode === "all") {
    try {
      const gemini = readGeminiConfig(env)
      result.trackB = await runTrackB({
        store: opts.store,
        fetchText: (url) => defaultFetchText(url),
        extract: gemini ? (source, text) => extractWithGemini(gemini, source, text) : null,
        model: gemini?.model ?? null,
        siteUrl: opts.siteUrl ?? null,
        dryRun,
        notify: (payload) => sendDiscord(env.DISCORD_WEBHOOK_URL, payload),
      })
    } catch (e) {
      result.trackB = { error: e instanceof Error ? e.message : "트랙 B 실패" }
    }
  }
  return result
}

export { buildReviewEmbed }
