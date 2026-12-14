import { cn } from "@/lib/utils"

const STATUS_STYLE: Record<string, string> = {
  pending_review: "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300",
  success: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300",
  failed: "bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300",
  noop: "bg-muted text-muted-foreground",
}
const STATUS_LABEL: Record<string, string> = { pending_review: "검수 대기", success: "완료", failed: "실패", noop: "변경 없음" }

export function RunStatusBadge({ status }: { status: string }) {
  return <span className={cn("inline-flex rounded-full px-2 py-0.5 text-xs font-semibold whitespace-nowrap", STATUS_STYLE[status])}>{STATUS_LABEL[status] ?? status}</span>
}
