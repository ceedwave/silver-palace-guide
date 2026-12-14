import { GlossaryText } from "@/components/glossary/glossary-text"
import { ROLE_ICON } from "@/components/visual/symbols"
import type { RotationStep } from "@/lib/data/parse"
import type { CharacterRow } from "@/types/database"

type Char = Pick<CharacterRow, "id" | "name_ko" | "element" | "role">

/**
 * 퀵스왑 로테이션 타임라인 — 세로 스텝 + 스텝별 시간 비례 막대.
 * 캐릭터 색상은 속성 파스텔 토큰 사용.
 */
export function RotationTimeline({ steps, characters }: { steps: RotationStep[]; characters: Map<string, Char> }) {
  if (steps.length === 0) return <p className="text-muted-foreground text-sm">등록된 로테이션이 없습니다.</p>
  const total = steps.reduce((s, x) => s + (x.durationSec ?? 0), 0)
  const maxDur = Math.max(1, ...steps.map((s) => s.durationSec ?? 0))

  return (
    <div className="space-y-4">
      {total > 0 ? (
        <div>
          <div className="flex h-3 w-full overflow-hidden rounded-full" role="img" aria-label={`전체 로테이션 약 ${total}초`}>
            {steps.map((s) => {
              const c = s.characterId ? characters.get(s.characterId) : undefined
              return (
                <span
                  key={s.step}
                  title={`${s.step}. ${c?.name_ko ?? ""} ${s.durationSec ?? 0}초`}
                  className="border-background border-r last:border-r-0"
                  style={{ width: `${((s.durationSec ?? 0) / total) * 100}%`, backgroundColor: c ? `var(--element-${c.element}-fg)` : "var(--muted-foreground)", opacity: 0.75 }}
                />
              )
            })}
          </div>
          <p className="text-muted-foreground mt-1 text-right text-xs tabular-nums">총 약 {total}초</p>
        </div>
      ) : null}
      <ol className="relative space-y-3">
        <span aria-hidden className="from-brand-violet to-primary absolute top-3 bottom-3 left-[15px] w-0.5 bg-gradient-to-b opacity-30" />
        {steps.map((s) => {
          const c = s.characterId ? characters.get(s.characterId) : undefined
          const Icon = c ? ROLE_ICON[c.role] : null
          return (
            <li key={s.step} className="relative flex gap-3">
              <span
                className="relative z-10 flex size-8 shrink-0 items-center justify-center rounded-full text-sm font-bold tabular-nums ring-4 ring-[var(--background)]"
                style={{ backgroundColor: c ? `var(--element-${c.element}-bg)` : "var(--muted)", color: c ? `var(--element-${c.element}-fg)` : "inherit" }}
              >
                {s.step}
              </span>
              <div className="bg-card min-w-0 flex-1 space-y-1.5 rounded-xl border p-3">
                <div className="flex items-center gap-2 text-sm font-semibold">
                  {Icon ? <Icon className="text-muted-foreground size-4" /> : null}
                  {c?.name_ko ?? "미상"}
                  {s.durationSec ? <span className="text-muted-foreground ml-auto text-xs font-normal tabular-nums">{s.durationSec}초</span> : null}
                </div>
                <p className="text-sm leading-relaxed"><GlossaryText>{s.action}</GlossaryText></p>
                {s.note ? <p className="text-muted-foreground text-xs leading-relaxed">↳ <GlossaryText>{s.note}</GlossaryText></p> : null}
                {s.durationSec ? (
                  <div className="bg-muted h-1 overflow-hidden rounded-full">
                    <div className="bg-brand-gradient h-full rounded-full" style={{ width: `${(s.durationSec / maxDur) * 100}%` }} />
                  </div>
                ) : null}
              </div>
            </li>
          )
        })}
      </ol>
    </div>
  )
}
