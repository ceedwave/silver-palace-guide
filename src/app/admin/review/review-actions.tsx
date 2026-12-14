"use client"

import { CalendarClockIcon, CheckIcon, XIcon } from "lucide-react"
import { useRouter } from "next/navigation"
import { useState } from "react"

import { useAdminAction } from "@/components/admin/use-admin-action"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"

import { approveRun, rejectRun } from "./actions"

/** datetime-local(브라우저 로컬 시각) → ISO(오프셋 포함) */
const toIso = (local: string) => (local ? new Date(local).toISOString() : "")

export function ReviewActions({ id, disabled, blockedReason }: { id: string; disabled?: boolean; blockedReason?: string }) {
  const router = useRouter()
  const { pending, run } = useAdminAction()
  const [at, setAt] = useState("")
  const [note, setNote] = useState("")
  const off = pending || disabled

  return (
    <section className="bg-card sticky bottom-3 z-10 space-y-3 rounded-xl border p-4 shadow-md" aria-label="검수 결정">
      {blockedReason ? <p className="text-sm text-amber-700 dark:text-amber-300">{blockedReason}</p> : null}
      <div className="flex flex-wrap items-center gap-2">
        <Button
          disabled={off}
          onClick={() =>
            run(() => approveRun({ id, mode: "now" }), {
              success: "승인하고 공개했습니다.",
              onSuccess: () => router.push("/admin/review"),
            })
          }
        >
          <CheckIcon className="size-4" /> 승인 & 즉시 공개
        </Button>
        <div className="flex flex-wrap items-center gap-2">
          <Input type="datetime-local" aria-label="예약 공개 시각" value={at} onChange={(e) => setAt(e.target.value)} className="h-9 w-52" />
          <Button
            variant="outline"
            disabled={off || !at}
            onClick={() =>
              run(() => approveRun({ id, mode: "scheduled", publish_at: toIso(at) }), {
                success: "예약 공개로 승인했습니다.",
                onSuccess: () => router.push("/admin/review"),
              })
            }
          >
            <CalendarClockIcon className="size-4" /> 예약 공개로 승인
          </Button>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Input placeholder="반려 사유 (선택)" aria-label="반려 사유" value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} className="h-9 min-w-48 flex-1" />
        <Button
          variant="destructive"
          disabled={off}
          onClick={() => run(() => rejectRun({ id, note }), { success: "반려 처리했습니다.", onSuccess: () => router.push("/admin/review") })}
        >
          <XIcon className="size-4" /> 반려
        </Button>
      </div>
    </section>
  )
}
