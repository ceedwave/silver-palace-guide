import type { TrackBPayload } from "@/lib/automation/payload"
import { countEntries } from "@/lib/automation/payload"
import { previewValue } from "@/lib/automation/diff"
import { TABLE_LABELS, type MasterTable } from "@/lib/validators/backup"

/** Discord Embed 한도: title 256 · description 4096 · field name 256 / value 1024 · fields 25 */
const clip = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1)}…` : s)

export type DiscordPayload = {
  username: string
  embeds: {
    title: string
    description: string
    url?: string
    color: number
    fields: { name: string; value: string; inline?: boolean }[]
    timestamp: string
    footer: { text: string }
  }[]
}

export function reviewUrl(siteUrl: string | null, runId: string): string {
  return `${siteUrl ?? ""}/admin/review/${runId}`
}

/** 검수 대기 알림 Embed (변경 요약 + /admin/review/[id] 바로가기) */
export function buildReviewEmbed(opts: { runId: string; payload: TrackBPayload; siteUrl: string | null; now?: Date }): DiscordPayload {
  const { payload } = opts
  const total = countEntries(payload)
  const fields: DiscordPayload["embeds"][number]["fields"] = []

  for (const [table, entries] of Object.entries(payload.tables)) {
    if (!entries?.length) continue
    const creates = entries.filter((e) => e.kind === "create").length
    const updates = entries.length - creates
    const sample = entries
      .slice(0, 4)
      .map((e) => {
        const first = e.changes[0]
        const detail = e.kind === "update" && first ? ` — ${first.field}: ${previewValue(first.before, 20)} → ${previewValue(first.after, 20)}` : ""
        return `• ${e.kind === "create" ? "신규" : "수정"} ${e.label}${detail}`
      })
      .join("\n")
    fields.push({
      name: clip(`${TABLE_LABELS[table as MasterTable] ?? table} · 신규 ${creates} / 수정 ${updates}`, 256),
      value: clip(sample + (entries.length > 4 ? `\n… 외 ${entries.length - 4}건` : ""), 1024),
    })
  }
  if (payload.rejected.length) {
    fields.push({
      name: `검증 거부 ${payload.rejected.length}건`,
      value: clip(payload.rejected.slice(0, 3).map((r) => `• ${r.label}: ${r.errors[0] ?? ""}`).join("\n"), 1024),
    })
  }

  const url = reviewUrl(opts.siteUrl, opts.runId)
  return {
    username: "실버 팰리스 자동화",
    embeds: [
      {
        title: clip(`검수 대기 ${total}건 — ${payload.source_name}`, 256),
        description: clip(`변경이 감지되어 검수 큐에 적재했습니다.\n[검수 화면 열기](${url})`, 4096),
        ...(opts.siteUrl ? { url } : {}),
        color: 0x6366f1,
        fields: fields.slice(0, 25),
        timestamp: (opts.now ?? new Date()).toISOString(),
        footer: { text: `run ${opts.runId.slice(0, 8)} · hash ${payload.source_hash.slice(0, 8)}` },
      },
    ],
  }
}

export type DiscordResult = { sent: boolean; skipped?: boolean; error?: string }

/** Webhook 미설정 시 스킵(정상 처리). 전송 실패도 파이프라인을 깨지 않고 결과로만 반환한다. */
export async function sendDiscord(webhookUrl: string | undefined, payload: DiscordPayload, fetchImpl: typeof fetch = fetch): Promise<DiscordResult> {
  if (!webhookUrl) return { sent: false, skipped: true }
  try {
    const res = await fetchImpl(webhookUrl, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(10_000),
    })
    return res.ok ? { sent: true } : { sent: false, error: `Discord ${res.status}` }
  } catch (e) {
    return { sent: false, error: e instanceof Error ? e.message : "Discord 전송 실패" }
  }
}
