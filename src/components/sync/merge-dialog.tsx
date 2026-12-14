"use client"

import { CloudIcon, CombineIcon, SmartphoneIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { useMergeRequest } from "@/lib/sync/hooks"
import type { MergePolicy } from "@/lib/sync/merge"

const OPTIONS: { key: MergePolicy; label: string; desc: string; icon: typeof CombineIcon; primary?: boolean }[] = [
  { key: "merge", label: "합치기 (권장)", desc: "두 쪽의 항목을 모두 살리고, 같은 항목은 더 최근에 수정한 값을 사용합니다.", icon: CombineIcon, primary: true },
  { key: "cloud", label: "클라우드 유지", desc: "계정에 저장된 데이터를 사용하고 이 기기의 로컬 데이터는 버립니다.", icon: CloudIcon },
  { key: "local", label: "현재 기기 덮어쓰기", desc: "이 기기의 데이터로 계정 데이터를 교체합니다. 클라우드에만 있던 항목은 삭제됩니다.", icon: SmartphoneIcon },
]

export function MergeDialog() {
  const req = useMergeRequest()
  return (
    <Dialog open={!!req} onOpenChange={(open) => !open && req?.resolve(null)}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>이 기기와 계정의 데이터를 어떻게 할까요?</DialogTitle>
          <DialogDescription className="tabular-nums">
            이 기기 {req?.local ?? 0}개 항목 · 계정 {req?.cloud ?? 0}개 항목이 발견되었습니다. 닫으면 이번에는 연결하지 않고 이 기기에만 저장합니다.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-2">
          {OPTIONS.map(({ key, label, desc, icon: Icon, primary }) => (
            <Button
              key={key}
              type="button"
              variant={primary ? "default" : "outline"}
              autoFocus={primary}
              className="h-auto w-full items-start justify-start gap-3 px-4 py-3 text-left whitespace-normal"
              onClick={() => req?.resolve(key)}
            >
              <Icon className="mt-0.5 size-4 shrink-0" />
              <span className="space-y-0.5">
                <span className="block text-sm font-semibold">{label}</span>
                <span className={primary ? "block text-xs font-normal opacity-90" : "text-muted-foreground block text-xs font-normal"}>{desc}</span>
              </span>
            </Button>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  )
}
