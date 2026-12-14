import Link from "next/link"

import { AdminPageHeader, firstParam, formatDateTime } from "@/components/admin/page-parts"
import { ReportStatusBadge } from "@/components/admin/status-badge"
import { adminPathForEntity, REPORT_STATUSES } from "@/lib/constants/admin"
import { createClient } from "@/lib/supabase/server"
import { cn } from "@/lib/utils"
import type { ReportStatus } from "@/types/database"

import { ReportRowForm } from "./report-row-form"

const FILTERS: { key: "pending" | ReportStatus | "all"; label: string }[] = [
  { key: "pending", label: "미처리" },
  ...REPORT_STATUSES,
  { key: "all", label: "전체" },
]

export default async function AdminReportsPage({ searchParams }: PageProps<"/admin/reports">) {
  const sp = await searchParams
  const filter = FILTERS.find((f) => f.key === firstParam(sp.status))?.key ?? "pending"
  const supabase = await createClient()
  let query = supabase.from("issue_reports").select("*").order("created_at", { ascending: false }).limit(200)
  if (filter === "pending") query = query.in("status", ["open", "in_progress"])
  else if (filter !== "all") query = query.eq("status", filter)
  const { data, error } = await query

  return (
    <>
      <AdminPageHeader title="오류 제보 처리함" description="유저 제보 확인 → 해당 엔티티 수정 → 처리 완료" />
      <nav className="mb-4 flex flex-wrap gap-1" aria-label="상태 필터">
        {FILTERS.map((f) => (
          <Link
            key={f.key}
            href={`/admin/reports?status=${f.key}`}
            className={cn("rounded-full border px-3 py-1 text-xs", filter === f.key ? "bg-primary text-primary-foreground border-primary" : "hover:bg-muted")}
          >
            {f.label}
          </Link>
        ))}
      </nav>
      {error ? <p className="text-destructive mb-2 text-sm">{error.message}</p> : null}
      <ul className="flex flex-col gap-2">
        {data?.length ? (
          data.map((r) => {
            const href = adminPathForEntity(r.entity_type, r.entity_id)
            return (
              <li key={r.id} className="bg-card rounded-xl border p-4">
                <div className="mb-2 flex flex-wrap items-center gap-2 text-xs">
                  <ReportStatusBadge status={r.status} />
                  <span className="bg-muted rounded px-1.5 py-0.5 font-mono">{r.entity_type}</span>
                  {href ? (
                    <Link href={href} className="text-primary hover:underline">
                      수정 화면으로 →
                    </Link>
                  ) : null}
                  <span className="text-muted-foreground ml-auto">
                    {formatDateTime(r.created_at)} · {r.user_id ? "회원" : "비회원"}
                  </span>
                </div>
                <p className="mb-3 text-sm whitespace-pre-wrap">{r.message}</p>
                <ReportRowForm key={`${r.status}:${r.admin_note ?? ""}`} id={r.id} status={r.status} adminNote={r.admin_note} />
              </li>
            )
          })
        ) : (
          <li className="bg-card text-muted-foreground rounded-xl border border-dashed p-10 text-center text-sm">해당 상태의 제보가 없습니다.</li>
        )}
      </ul>
    </>
  )
}
