import { CONTENT_STATUSES, REPORT_STATUSES } from "@/lib/constants/admin"
import { cn } from "@/lib/utils"
import type { ContentStatus, ReportStatus } from "@/types/database"

const STATUS_CLASS: Record<ContentStatus, string> = {
  draft: "bg-muted text-muted-foreground",
  pending_review: "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300",
  published: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300",
  archived: "bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-400",
}

export function StatusBadge({ status, publishAt }: { status: ContentStatus; publishAt?: string | null }) {
  const scheduled = status === "published" && publishAt && new Date(publishAt) > new Date()
  const label = scheduled ? "예약 공개" : (CONTENT_STATUSES.find((s) => s.key === status)?.label ?? status)
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold whitespace-nowrap",
        scheduled ? "bg-indigo-100 text-indigo-800 dark:bg-indigo-950 dark:text-indigo-300" : STATUS_CLASS[status],
      )}
      title={publishAt ? `공개 시각: ${new Date(publishAt).toLocaleString("ko-KR")}` : undefined}
    >
      {label}
    </span>
  )
}

const REPORT_CLASS: Record<ReportStatus, string> = {
  open: "bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300",
  in_progress: "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300",
  resolved: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300",
  dismissed: "bg-muted text-muted-foreground",
}

export function ReportStatusBadge({ status }: { status: ReportStatus }) {
  return (
    <span className={cn("inline-flex rounded-full px-2 py-0.5 text-xs font-semibold whitespace-nowrap", REPORT_CLASS[status])}>
      {REPORT_STATUSES.find((s) => s.key === status)?.label ?? status}
    </span>
  )
}

export function IdentityMismatchBadge() {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold whitespace-nowrap text-amber-800 dark:bg-amber-950 dark:text-amber-300">
      ⚠ 신분 불일치 · 고유 패시브 미발동
    </span>
  )
}
