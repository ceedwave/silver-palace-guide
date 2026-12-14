"use client"

import { CheckIcon, PuzzleIcon } from "lucide-react"
import { useState } from "react"

import type { BoardClue } from "@/components/caseboard/types"
import type { CaseBoardApi } from "@/components/caseboard/use-case-board"
import { Textarea } from "@/components/ui/textarea"
import { cn } from "@/lib/utils"

const TYPE_LABEL: Record<BoardClue["clueType"], string> = { evidence: "증거", testimony: "증언", document: "문서", suspect: "용의자" }
const SUSPECT_TAGS = ["유력 용의자", "알리바이 확인", "재조사 필요"]

/** 단서 퍼즐 트레이: 칩을 체크(획득)하거나, 칩을 골라 퍼즐 노드의 빈 슬롯에 결합한다 */
export function ClueTray({ clues, api, className }: { clues: BoardClue[]; api: CaseBoardApi; className?: string }) {
  const [openId, setOpenId] = useState<string | null>(null)
  const open = clues.find((c) => c.id === openId) ?? null
  const openState = open ? api.clueValues[open.id] : undefined

  return (
    <section aria-label="단서 퍼즐 트레이" className={cn("bg-card rounded-2xl border p-3", className)}>
      <div className="mb-2 flex items-center justify-between gap-2">
        <h2 className="flex items-center gap-1.5 text-sm font-semibold">
          <PuzzleIcon className="text-primary size-4" /> 단서 트레이
          <span className="text-muted-foreground text-xs font-normal tabular-nums">{api.collected.size}/{clues.length}</span>
        </h2>
        {api.armedClue ? <span className="text-primary text-xs font-medium">퍼즐 슬롯을 눌러 결합하세요</span> : null}
      </div>
      {clues.length === 0 ? <p className="text-muted-foreground text-xs">이 사건에는 등록된 단서가 없습니다.</p> : null}
      <ul className="flex flex-wrap gap-2">
        {clues.map((c) => {
          const got = api.collected.has(c.id)
          const armed = api.armedClue === c.id
          const shielded = c.isSpoiler && !got && !api.spoilerUnlocked
          return (
            <li key={c.id}>
              <div
                className={cn(
                  "relative flex items-center gap-1 rounded-xl border-2 py-1 pr-2.5 pl-1 text-xs transition-all",
                  got ? "border-[#8b5cf6] bg-[#8b5cf6]/10" : "border-dashed border-muted-foreground/50",
                  armed && "border-[#6366f1] bg-[#6366f1]/10 ring-2 ring-[#6366f1]/40",
                )}
              >
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={got}
                  aria-label={`${shielded ? "숨겨진 단서" : c.title} 획득 체크`}
                  onClick={() => api.setClue(c.id, { collected: !got })}
                  className={cn("grid size-6 place-items-center rounded-md", got ? "bg-brand-gradient text-white" : "bg-muted text-muted-foreground")}
                >
                  {got ? <CheckIcon className="size-3.5" /> : <PuzzleIcon className="size-3.5" />}
                </button>
                <button
                  type="button"
                  onClick={() => (got ? setOpenId(openId === c.id ? null : c.id) : api.setArmedClue(armed ? null : c.id))}
                  className={cn("max-w-40 truncate text-left font-medium", shielded && "blur-[5px] select-none")}
                  aria-label={got ? `${c.title} 상세 열기` : `${shielded ? "숨겨진 단서" : c.title} 결합 대기`}
                >
                  {c.title}
                </button>
                {got ? (
                  <button type="button" className="text-muted-foreground ml-0.5 text-[10px] underline" onClick={() => setOpenId(openId === c.id ? null : c.id)}>
                    메모
                  </button>
                ) : null}
              </div>
            </li>
          )
        })}
      </ul>
      {open ? (
        <div className="bg-background mt-3 space-y-2 rounded-xl border p-3 text-xs">
          <p className="font-semibold">
            {open.title} <span className="text-muted-foreground font-normal">· {TYPE_LABEL[open.clueType]}</span>
          </p>
          {open.locationHint ? <p className="text-muted-foreground">힌트: {open.locationHint}</p> : null}
          <p className="leading-relaxed">{open.description}</p>
          <div className="flex flex-wrap gap-1.5">
            {SUSPECT_TAGS.map((t) => {
              const on = openState?.suspect_tag === t
              return (
                <button
                  key={t}
                  type="button"
                  aria-pressed={on}
                  onClick={() => api.setClue(open.id, { suspect_tag: on ? null : t })}
                  className={cn("rounded-full border px-2.5 py-0.5", on ? "border-primary bg-primary text-primary-foreground" : "bg-card text-muted-foreground")}
                >
                  {t}
                </button>
              )
            })}
          </div>
          <Textarea
            aria-label={`${open.title} 개인 메모`}
            placeholder="이 단서에 대한 내 메모"
            value={openState?.personal_note ?? ""}
            maxLength={1000}
            onChange={(e) => api.setClue(open.id, { personal_note: e.target.value || null })}
            className="min-h-16 text-xs"
          />
        </div>
      ) : null}
    </section>
  )
}
