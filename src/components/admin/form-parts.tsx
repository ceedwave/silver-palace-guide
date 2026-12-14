"use client"

import { Loader2, Trash2 } from "lucide-react"
import { useRouter } from "next/navigation"
import { useState } from "react"
import { toast } from "sonner"

import { DateTimeInput, Field, NativeSelect, TextInput } from "@/components/admin/fields"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import type { ActionResult } from "@/lib/admin/action-result"
import { CONTENT_STATUSES, toOptions } from "@/lib/constants/admin"
import { cn } from "@/lib/utils"
import type { ContentStatus } from "@/types/database"

export function FormSection({
  title,
  description,
  children,
  className,
}: {
  title: string
  description?: string
  children: React.ReactNode
  className?: string
}) {
  return (
    <section className={cn("bg-card rounded-xl border p-4 md:p-5", className)}>
      <div className="mb-4">
        <h2 className="text-base font-semibold">{title}</h2>
        {description ? <p className="text-muted-foreground mt-0.5 text-xs">{description}</p> : null}
      </div>
      <div className="grid gap-4 md:grid-cols-2">{children}</div>
    </section>
  )
}

export function SubmitButton({ pending, children = "저장", disabled }: { pending: boolean; children?: React.ReactNode; disabled?: boolean }) {
  return (
    <Button type="submit" disabled={pending || disabled}>
      {pending ? <Loader2 className="animate-spin" /> : null}
      {children}
    </Button>
  )
}

/** 상태 워크플로우(draft → pending_review → published → archived) + 예약 공개 + 패치 버전 */
export function StatusPublishFields({
  status,
  publishAt,
  patchVersion,
  onChange,
  showSchedule = true,
}: {
  status: ContentStatus
  publishAt?: string | null
  patchVersion?: string
  onChange: (patch: { status?: ContentStatus; publish_at?: string | null; patch_version?: string }) => void
  showSchedule?: boolean
}) {
  const scheduled = status === "published" && publishAt && new Date(publishAt) > new Date()
  return (
    <>
      <Field label="공개 상태" hint={scheduled ? "예약 공개: 지정 시각 이후 공개 조회됩니다." : undefined}>
        <NativeSelect value={status} onChange={(v) => onChange({ status: v as ContentStatus })} options={toOptions(CONTENT_STATUSES)} />
      </Field>
      {showSchedule ? (
        <Field label="예약 공개 시각 (publish_at)" hint="비우면 '공개' 상태 즉시 노출. 로컬 시간 기준 입력">
          <DateTimeInput value={publishAt} onChange={(v) => onChange({ publish_at: v })} />
        </Field>
      ) : null}
      {patchVersion !== undefined ? (
        <Field label="기준 패치 버전">
          <TextInput value={patchVersion} onChange={(v) => onChange({ patch_version: v })} placeholder="1.0" />
        </Field>
      ) : null}
    </>
  )
}

export function DeleteButton({
  action,
  title = "삭제하시겠어요?",
  description = "이 작업은 되돌릴 수 없습니다.",
  redirectTo,
  size = "default",
  label = "삭제",
}: {
  action: () => Promise<ActionResult<unknown>>
  title?: string
  description?: string
  redirectTo?: string
  size?: "default" | "sm" | "icon-sm"
  label?: string
}) {
  const router = useRouter()
  const [pending, setPending] = useState(false)
  const [open, setOpen] = useState(false)

  async function handle() {
    setPending(true)
    try {
      const result = await action()
      if (!result.ok) {
        toast.error(result.error)
        return
      }
      toast.success("삭제했습니다.")
      setOpen(false)
      if (redirectTo) router.push(redirectTo)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "삭제에 실패했습니다.")
    } finally {
      setPending(false)
    }
  }

  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger asChild>
        <Button type="button" variant="destructive" size={size} aria-label={label}>
          <Trash2 />
          {size === "icon-sm" ? null : label}
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending}>취소</AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            disabled={pending}
            onClick={(e) => {
              e.preventDefault()
              void handle()
            }}
          >
            {pending ? "삭제 중…" : "삭제"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
