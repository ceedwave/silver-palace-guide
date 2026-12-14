"use client"

import { Fragment, useState } from "react"

import type { CaseBoardApi } from "@/components/caseboard/use-case-board"
import { Textarea } from "@/components/ui/textarea"
import { cn } from "@/lib/utils"

/** 의존성 없는 제한적 마크다운 미리보기: 단락·목록·굵게만 지원하고 모든 텍스트는 React가 이스케이프한다 */
function inline(text: string) {
  return text.split(/(\*\*[^*]+\*\*)/g).map((part, i) =>
    part.startsWith("**") && part.endsWith("**") && part.length > 4 ? <strong key={i}>{part.slice(2, -2)}</strong> : <Fragment key={i}>{part}</Fragment>,
  )
}
export function MiniMarkdown({ source }: { source: string }) {
  const lines = source.split("\n")
  const blocks: React.ReactNode[] = []
  let list: string[] = []
  const flush = () => {
    if (list.length) {
      blocks.push(<ul key={`l${blocks.length}`} className="list-disc space-y-0.5 pl-5">{list.map((x, i) => <li key={i}>{inline(x)}</li>)}</ul>)
      list = []
    }
  }
  for (const line of lines) {
    const m = /^\s*[-*]\s+(.*)$/.exec(line)
    if (m) list.push(m[1])
    else {
      flush()
      if (line.trim()) blocks.push(<p key={`p${blocks.length}`}>{inline(line)}</p>)
    }
  }
  flush()
  return <div className="space-y-1.5 text-sm leading-relaxed">{blocks}</div>
}

export function HypothesisEditor({ value, onChange, label = "내 추리 가설" }: { value: string; onChange: (v: string) => void; label?: string }) {
  const [preview, setPreview] = useState(false)
  return (
    <section className="bg-card space-y-2 rounded-2xl border p-3">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold">{label}</h2>
        <div className="flex gap-1 text-xs">
          {([false, true] as const).map((p) => (
            <button key={String(p)} type="button" aria-pressed={preview === p} onClick={() => setPreview(p)} className={cn("rounded-md px-2 py-1", preview === p ? "bg-accent text-accent-foreground font-semibold" : "text-muted-foreground")}>
              {p ? "미리보기" : "편집"}
            </button>
          ))}
        </div>
      </div>
      {preview ? (
        value.trim() ? <MiniMarkdown source={value} /> : <p className="text-muted-foreground text-sm">아직 작성한 내용이 없어요.</p>
      ) : (
        <Textarea
          aria-label={label}
          value={value}
          maxLength={10000}
          onChange={(e) => onChange(e.target.value)}
          placeholder={"- 용의자 A는 자정 알리바이가 불확실\n- **단서 2**와 모순되는 증언 확인"}
          className="min-h-32 text-sm"
        />
      )}
      <p className="text-muted-foreground text-[11px]">입력 후 0.5초 뒤 자동 저장 · 로그인하면 기기 간 동기화됩니다 (굵게·목록 지원)</p>
    </section>
  )
}

export function CaseNotes({ api }: { api: CaseBoardApi }) {
  return <HypothesisEditor value={api.note.hypothesis_md} onChange={(v) => api.setNote({ hypothesis_md: v })} />
}
