"use client"

import { useState } from "react"

import { NativeSelect } from "@/components/admin/fields"
import { useAdminAction } from "@/components/admin/use-admin-action"
import { Button } from "@/components/ui/button"
import { REPORT_STATUSES, toOptions } from "@/lib/constants/admin"
import type { ReportStatus } from "@/types/database"

import { updateReport } from "./actions"

export function ReportRowForm({ id, status, adminNote }: { id: string; status: ReportStatus; adminNote: string | null }) {
  const [s, setS] = useState<ReportStatus>(status)
  const [note, setNote] = useState(adminNote ?? "")
  const { pending, run } = useAdminAction()
  const dirty = s !== status || note !== (adminNote ?? "")

  return (
    <form
      className="flex flex-col gap-1.5 sm:flex-row sm:items-center"
      onSubmit={(e) => {
        e.preventDefault()
        run(() => updateReport({ id, status: s, admin_note: note }), { success: "처리 상태를 저장했습니다." })
      }}
    >
      <NativeSelect value={s} onChange={(x) => setS(x as ReportStatus)} options={toOptions(REPORT_STATUSES)} className="sm:w-28" />
      <input
        value={note}
        onChange={(e) => setNote(e.target.value)}
        placeholder="관리자 메모"
        className="border-input dark:bg-input/30 h-8 min-w-0 flex-1 rounded-lg border bg-transparent px-2 text-sm outline-none"
      />
      <Button type="submit" size="sm" disabled={pending || !dirty}>
        저장
      </Button>
    </form>
  )
}
