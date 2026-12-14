import { notFound } from "next/navigation"

import { AdminPageHeader, formatDateTime } from "@/components/admin/page-parts"
import { RunStatusBadge } from "@/components/admin/run-status-badge"
import { parseTrackBPayload, type RowEntry } from "@/lib/automation/payload"
import { previewValue } from "@/lib/automation/diff"
import { createClient } from "@/lib/supabase/server"
import { TABLE_LABELS, type MasterTable } from "@/lib/validators/backup"
import { cn } from "@/lib/utils"

import { ReviewActions } from "../review-actions"

const DECISION_LABEL = { approved: "승인(즉시 공개)", scheduled: "예약 공개로 승인", rejected: "반려" } as const

function Value({ v }: { v: unknown }) {
  if (v === null || v === undefined || v === "") return <span className="text-muted-foreground">(없음)</span>
  const text = typeof v === "string" ? v : JSON.stringify(v, null, 1)
  return <span className="break-words whitespace-pre-wrap">{previewValue(text, 400)}</span>
}

function EntryCard({ entry }: { entry: RowEntry }) {
  const isNew = entry.kind === "create"
  return (
    <li className="bg-card rounded-xl border p-3">
      <div className="mb-2 flex flex-wrap items-center gap-2">
        <span className={cn("rounded-full px-2 py-0.5 text-xs font-semibold", isNew ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300" : "bg-indigo-100 text-indigo-800 dark:bg-indigo-950 dark:text-indigo-300")}>
          {isNew ? "신규" : "수정"}
        </span>
        <span className="font-medium">{entry.label}</span>
        <span className="text-muted-foreground text-xs tabular-nums">변경 필드 {entry.changes.length}</span>
      </div>
      {entry.warnings.length ? (
        <ul className="mb-2 space-y-0.5 text-xs text-amber-700 dark:text-amber-300">
          {entry.warnings.map((w) => <li key={w}>⚠ {w}</li>)}
        </ul>
      ) : null}
      <div className="overflow-x-auto">
        <table className="w-full text-xs">
          <thead>
            <tr className="text-muted-foreground border-b text-left">
              <th className="w-36 py-1 pr-2 font-medium">필드</th>
              {!isNew ? <th className="w-1/2 py-1 pr-2 font-medium">기존</th> : null}
              <th className="py-1 font-medium">{isNew ? "값" : "변경 후"}</th>
            </tr>
          </thead>
          <tbody>
            {entry.changes.map((c) => (
              <tr key={c.field} className="border-b align-top last:border-0">
                <td className="py-1.5 pr-2 font-mono">{c.field}</td>
                {!isNew ? (
                  <td className="bg-rose-50 py-1.5 pr-2 dark:bg-rose-950/30"><Value v={c.before} /></td>
                ) : null}
                <td className={cn("py-1.5", isNew ? "" : "bg-emerald-50 dark:bg-emerald-950/30")}><Value v={c.after} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </li>
  )
}

export default async function ReviewDetailPage({ params }: PageProps<"/admin/review/[id]">) {
  const { id } = await params
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound()
  const supabase = await createClient()
  const { data: run } = await supabase.from("automation_runs").select("*").eq("id", id).maybeSingle()
  if (!run) notFound()

  const payload = parseTrackBPayload(run.extracted_payload)
  const pending = run.status === "pending_review"
  const blocked = !payload ? "저장된 추출 결과를 해석할 수 없어 승인할 수 없습니다." : undefined

  return (
    <>
      <AdminPageHeader
        title={payload?.source_name || "자동화 실행"}
        description={`${formatDateTime(run.created_at)} · ${run.source_url ?? ""}`}
        back={{ href: "/admin/review", label: "검수 목록" }}
        action={<RunStatusBadge status={run.status} />}
      />

      {run.error_message ? <p className="mb-4 rounded-lg bg-rose-50 p-3 text-sm text-rose-800 dark:bg-rose-950/40 dark:text-rose-200">{run.error_message}</p> : null}

      {payload?.decision ? (
        <p className="bg-muted mb-4 rounded-lg p-3 text-sm">
          처리 결과: <strong>{DECISION_LABEL[payload.decision.kind] ?? payload.decision.kind}</strong> · {formatDateTime(payload.decision.at)}
          {payload.decision.publish_at ? ` · 공개 ${formatDateTime(payload.decision.publish_at)}` : ""}
          {payload.decision.note ? ` · ${payload.decision.note}` : ""}
        </p>
      ) : null}

      {payload ? (
        <div className="space-y-6">
          <p className="text-muted-foreground text-xs tabular-nums">
            소스 해시 {payload.source_hash.slice(0, 12)}… {payload.model ? `· 모델 ${payload.model}` : ""}
          </p>
          {(Object.entries(payload.tables) as [MasterTable, RowEntry[]][])
            .filter(([, list]) => list?.length)
            .map(([table, list]) => (
              <section key={table} aria-label={TABLE_LABELS[table] ?? table} className="space-y-2">
                <h2 className="text-sm font-semibold">
                  {TABLE_LABELS[table] ?? table} <span className="text-muted-foreground font-normal tabular-nums">({list.length})</span>
                </h2>
                <ul className="space-y-2">{list.map((e, i) => <EntryCard key={`${e.label}-${i}`} entry={e} />)}</ul>
              </section>
            ))}

          {payload.rejected.length ? (
            <section aria-label="검증 거부 항목" className="space-y-2">
              <h2 className="text-sm font-semibold text-rose-700 dark:text-rose-300">자동 검증에서 거부된 항목 ({payload.rejected.length}) — 승인해도 반영되지 않습니다</h2>
              <ul className="space-y-2">
                {payload.rejected.map((r, i) => (
                  <li key={i} className="rounded-xl border border-rose-200 bg-rose-50/60 p-3 text-sm dark:border-rose-900 dark:bg-rose-950/30">
                    <p className="font-medium">{r.label} <span className="text-muted-foreground font-mono text-xs">{r.table}</span></p>
                    <ul className="mt-1 list-disc pl-5 text-xs">{r.errors.map((e) => <li key={e}>{e}</li>)}</ul>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </div>
      ) : (
        <pre className="bg-muted overflow-x-auto rounded-lg p-3 text-xs">{JSON.stringify(run.extracted_payload, null, 2)}</pre>
      )}

      {pending ? (
        <div className="mt-6">
          <ReviewActions id={run.id} disabled={!payload} blockedReason={blocked} />
        </div>
      ) : null}
    </>
  )
}
