import Link from "next/link"

import { AdminPageHeader, DataTable, EmptyRow, formatDateTime, Td, Th } from "@/components/admin/page-parts"
import { RunStatusBadge } from "@/components/admin/run-status-badge"
import { countEntries, parseTrackBPayload } from "@/lib/automation/payload"
import { createClient } from "@/lib/supabase/server"

const JOB_LABEL: Record<string, string> = { wiki_watcher: "소스 감시 (트랙 B)", scheduled_publish: "예약 공개·만료 정리 (트랙 A)" }

export default async function AdminReviewPage() {
  const supabase = await createClient()
  const [pending, history] = await Promise.all([
    supabase.from("automation_runs").select("*").eq("status", "pending_review").order("created_at", { ascending: false }).limit(50),
    supabase.from("automation_runs").select("id, job_type, source_url, status, error_message, created_at, extracted_payload").neq("status", "pending_review").order("created_at", { ascending: false }).limit(50),
  ])

  return (
    <>
      <AdminPageHeader title="자동화 검수" description="AI가 적재한 변경을 확인하고 1클릭으로 승인·반려합니다. 승인 전에는 공개 페이지에 반영되지 않습니다." />

      <h2 className="mb-2 text-sm font-semibold">검수 대기 ({pending.data?.length ?? 0})</h2>
      <ul className="mb-8 flex flex-col gap-2">
        {pending.data?.length ? (
          pending.data.map((r) => {
            const p = parseTrackBPayload(r.extracted_payload)
            return (
              <li key={r.id}>
                <Link href={`/admin/review/${r.id}`} className="bg-card hover:border-primary/40 flex flex-wrap items-center gap-3 rounded-xl border p-4 transition-colors">
                  <RunStatusBadge status={r.status} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{p?.source_name || r.source_url || "(알 수 없는 소스)"}</p>
                    <p className="text-muted-foreground text-xs tabular-nums">
                      {p ? `변경 ${countEntries(p)}건 · 거부 ${p.rejected.length}건` : "해석할 수 없는 기록"} · {formatDateTime(r.created_at)}
                    </p>
                  </div>
                  <span className="text-primary text-sm">검수하기 →</span>
                </Link>
              </li>
            )
          })
        ) : (
          <li className="text-muted-foreground bg-card rounded-xl border border-dashed py-10 text-center text-sm">검수 대기 중인 항목이 없습니다.</li>
        )}
      </ul>

      <h2 className="mb-2 text-sm font-semibold">실행 이력 (최근 50건)</h2>
      <DataTable>
        <thead>
          <tr>
            <Th>시각</Th>
            <Th>작업</Th>
            <Th>상태</Th>
            <Th>소스 / 메시지</Th>
          </tr>
        </thead>
        <tbody>
          {history.data?.length ? (
            history.data.map((r) => (
              <tr key={r.id}>
                <Td className="whitespace-nowrap tabular-nums">{formatDateTime(r.created_at)}</Td>
                <Td>{JOB_LABEL[r.job_type] ?? r.job_type}</Td>
                <Td><RunStatusBadge status={r.status} /></Td>
                <Td className="text-muted-foreground max-w-md truncate">
                  {r.status === "success" && r.job_type === "wiki_watcher" ? (
                    <Link href={`/admin/review/${r.id}`} className="hover:text-foreground underline">처리 결과 보기</Link>
                  ) : (
                    (r.error_message ?? r.source_url ?? "")
                  )}
                </Td>
              </tr>
            ))
          ) : (
            <EmptyRow colSpan={4}>실행 이력이 없습니다.</EmptyRow>
          )}
        </tbody>
      </DataTable>
    </>
  )
}
