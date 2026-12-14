"use client"

import { FlagIcon } from "lucide-react"
import { useState, useTransition } from "react"
import { toast } from "sonner"

import { submitIssueReport } from "@/components/report/report-actions"
import { Button } from "@/components/ui/button"
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"

type Props = {
  entityType: "character" | "motive" | "party" | "code" | "guide"
  entityId?: string | null
  entityName: string
}

const MAX = 1000

/** 상세 페이지 하단 오류/개선 제보 모달 (비로그인 포함) */
export function ReportDialog({ entityType, entityId, entityName }: Props) {
  const [open, setOpen] = useState(false)
  const [message, setMessage] = useState("")
  const [website, setWebsite] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [pending, start] = useTransition()

  function submit() {
    setError(null)
    start(async () => {
      const res = await submitIssueReport({ entity_type: entityType, entity_id: entityId ?? null, message, website })
      if (res.ok) {
        toast.success("제보가 접수되었습니다. 확인 후 반영할게요!")
        setMessage("")
        setOpen(false)
      } else {
        setError(res.error)
      }
    })
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <FlagIcon className="size-4" />
          오류 · 개선 제보
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>오류 · 개선 제보</DialogTitle>
          <DialogDescription>「{entityName}」의 오타, 수치 변경, 보완이 필요한 내용을 알려 주세요.</DialogDescription>
        </DialogHeader>
        <div className="space-y-2">
          <Label htmlFor="report-message">제보 내용</Label>
          <Textarea
            id="report-message"
            value={message}
            maxLength={MAX}
            rows={5}
            placeholder="예) 2돌파 효율 수치가 1.0.2 패치 이후 변경된 것 같아요."
            onChange={(e) => setMessage(e.target.value)}
          />
          <div className="text-muted-foreground flex justify-between text-xs">
            <span className={error ? "text-destructive" : ""}>{error ?? "10자 이상 작성해 주세요."}</span>
            <span className="tabular-nums">{message.length} / {MAX}</span>
          </div>
          {/* 허니팟: 화면 밖, 탭 이동 제외 */}
          <input
            tabIndex={-1}
            autoComplete="off"
            aria-hidden
            value={website}
            onChange={(e) => setWebsite(e.target.value)}
            className="absolute -left-[9999px] h-0 w-0 opacity-0"
            name="website"
          />
        </div>
        <DialogFooter>
          <Button onClick={submit} disabled={pending || message.trim().length < 10}>
            {pending ? "접수 중…" : "제보하기"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
