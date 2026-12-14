import { AlertTriangle, Bot, CalendarClock, ClipboardCheck, Flag } from "lucide-react"
import Link from "next/link"

import { ReportStatusBadge } from "@/components/admin/status-badge"
import { AdminPageHeader, formatDateTime } from "@/components/admin/page-parts"
import { createClient } from "@/lib/supabase/server"

const REVIEW_TABLES = [
  { table: "characters", label: "캐릭터", href: "/admin/characters", titleCol: "name_ko" },
  { table: "motives", label: "동기 카드", href: "/admin/motives", titleCol: "name_ko" },
  { table: "party_presets", label: "파티 프리셋", href: "/admin/parties", titleCol: "title" },
  { table: "story_cases", label: "사건", href: "/admin/cases", titleCol: "title" },
  { table: "equipment_sets", label: "장비 세트", href: "/admin/gear", titleCol: "name_ko" },
  { table: "epiphanies", label: "계시", href: "/admin/gear", titleCol: "name_ko" },
  { table: "catalysts", label: "촉매", href: "/admin/gear", titleCol: "name_ko" },
] as const

const SCHEDULE_TABLES = REVIEW_TABLES.slice(0, 4)

export default async function AdminDashboardPage() {
  const supabase = await createClient()
  const nowIso = new Date().toISOString()

  const [reviewCounts, automationPending, reports, openReportCount, scheduled] = await Promise.all([
    Promise.all(
      REVIEW_TABLES.map(async (t) => {
        const { count } = await supabase.from(t.table).select("id", { count: "exact", head: true }).eq("status", "pending_review")
        return { ...t, count: count ?? 0 }
      }),
    ),
    supabase.from("automation_runs").select("id", { count: "exact", head: true }).eq("status", "pending_review"),
    supabase
      .from("issue_reports")
      .select("id, entity_type, message, status, created_at")
      .in("status", ["open", "in_progress"])
      .order("created_at", { ascending: false })
      .limit(5),
    supabase.from("issue_reports").select("id", { count: "exact", head: true }).in("status", ["open", "in_progress"]),
    Promise.all(
      SCHEDULE_TABLES.map(async (t) => {
        const { data } = await supabase
          .from(t.table)
          .select(`id, publish_at, ${t.titleCol}`)
          .eq("status", "published")
          .gt("publish_at", nowIso)
          .order("publish_at", { ascending: true })
          .limit(10)
        return ((data ?? []) as unknown as Record<string, string>[]).map((row) => ({
          id: row.id,
          title: row[t.titleCol],
          publishAt: row.publish_at,
          label: t.label,
          href: `${t.href}/${row.id}`,
        }))
      }),
    ).then((lists) => lists.flat().sort((a, b) => a.publishAt.localeCompare(b.publishAt))),
  ])

  const totalPending = reviewCounts.reduce((sum, t) => sum + t.count, 0)

  return (
    <>
      <AdminPageHeader title="관리자 대시보드" description="검수 대기 큐 · 오류 제보 · 예약 공개 현황" />

      <div className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard icon={ClipboardCheck} label="검수 대기" value={totalPending} hint="수동 작성 초안 (pending_review)" />
        <StatCard icon={Bot} label="자동화 검수 대기" value={automationPending.count ?? 0} hint="AI 적재 · 1클릭 승인" href="/admin/review" />
        <StatCard icon={Flag} label="미처리 오류 제보" value={openReportCount.count ?? 0} href="/admin/reports" />
        <StatCard icon={CalendarClock} label="예약 공개" value={scheduled.length} />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="검수 대기 (pending_review)">
          <ul className="divide-y">
            {reviewCounts.map((t) => (
              <li key={t.table} className="flex items-center justify-between py-2 text-sm">
                <Link href={`${t.href}?status=pending_review`} className="hover:text-primary">
                  {t.label}
                </Link>
                <span className={t.count ? "font-semibold text-amber-600 tabular-nums" : "text-muted-foreground tabular-nums"}>{t.count}</span>
              </li>
            ))}
          </ul>
        </Panel>

        <Panel title="미처리 오류 제보" action={<Link href="/admin/reports" className="text-primary text-xs hover:underline">전체 보기</Link>}>
          {reports.data?.length ? (
            <ul className="divide-y">
              {reports.data.map((r) => (
                <li key={r.id} className="flex items-start gap-2 py-2 text-sm">
                  <ReportStatusBadge status={r.status} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate">{r.message}</p>
                    <p className="text-muted-foreground text-xs">
                      {r.entity_type} · {formatDateTime(r.created_at)}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <Empty>미처리 제보가 없습니다.</Empty>
          )}
        </Panel>

        <Panel title="예약 공개 현황" className="lg:col-span-2">
          {scheduled.length ? (
            <ul className="divide-y">
              {scheduled.map((s) => (
                <li key={`${s.label}-${s.id}`} className="flex items-center gap-3 py-2 text-sm">
                  <span className="text-muted-foreground w-20 shrink-0 text-xs">{s.label}</span>
                  <Link href={s.href} className="hover:text-primary min-w-0 flex-1 truncate">
                    {s.title}
                  </Link>
                  <span className="text-indigo-600 tabular-nums dark:text-indigo-300">{formatDateTime(s.publishAt)}</span>
                </li>
              ))}
            </ul>
          ) : (
            <Empty>예약된 공개 항목이 없습니다.</Empty>
          )}
          <p className="text-muted-foreground mt-3 flex items-center gap-1 text-xs">
            <AlertTriangle className="size-3" />
            예약 시각 도래 시 RLS가 즉시 공개 조회를 허용합니다. 정각 캐시 갱신은 자동화 크론(트랙 A, 매시)이 처리합니다.
          </p>
        </Panel>
      </div>
    </>
  )
}

function StatCard({
  icon: Icon,
  label,
  value,
  hint,
  href,
}: {
  icon: React.ComponentType<{ className?: string }>
  label: string
  value: number
  hint?: string
  href?: string
}) {
  const body = (
    <div className="bg-card hover:border-primary/40 rounded-xl border p-4 transition-colors">
      <div className="text-muted-foreground flex items-center gap-2 text-xs">
        <Icon className="size-4" />
        {label}
      </div>
      <p className="mt-1 text-3xl font-bold tabular-nums">{value}</p>
      {hint ? <p className="text-muted-foreground mt-1 text-xs">{hint}</p> : null}
    </div>
  )
  return href ? <Link href={href}>{body}</Link> : body
}

function Panel({
  title,
  action,
  className,
  children,
}: {
  title: string
  action?: React.ReactNode
  className?: string
  children: React.ReactNode
}) {
  return (
    <section className={`bg-card rounded-xl border p-4 ${className ?? ""}`}>
      <div className="mb-2 flex items-center justify-between">
        <h2 className="text-sm font-semibold">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  )
}

function Empty({ children }: { children: React.ReactNode }) {
  return <p className="text-muted-foreground py-6 text-center text-sm">{children}</p>
}
