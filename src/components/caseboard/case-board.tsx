"use client"

import { EyeIcon, EyeOffIcon, RotateCcwIcon, TrophyIcon } from "lucide-react"
import dynamic from "next/dynamic"
import { useSyncExternalStore } from "react"

import { CaseNotes } from "@/components/caseboard/case-notes"
import { ClueTray } from "@/components/caseboard/clue-tray"
import { FlowTimeline } from "@/components/caseboard/flow-timeline"
import type { BoardCase } from "@/components/caseboard/types"
import { useCaseBoard } from "@/components/caseboard/use-case-board"
import { Button } from "@/components/ui/button"
import { Switch } from "@/components/ui/switch"
import { useHydrated } from "@/lib/sync/hooks"

// React Flow는 번들이 크므로 PC 보드에서만 지연 로드한다
const CaseFlow = dynamic(() => import("@/components/caseboard/case-flow").then((m) => m.CaseFlow), {
  ssr: false,
  loading: () => <div className="bg-muted h-[420px] animate-pulse rounded-2xl" />,
})

const QUERY = "(min-width: 768px)"
function useIsDesktop() {
  return useSyncExternalStore(
    (cb) => {
      const m = window.matchMedia(QUERY)
      m.addEventListener("change", cb)
      return () => m.removeEventListener("change", cb)
    },
    () => window.matchMedia(QUERY).matches,
    () => false,
  )
}

/** 내가 지나온 활성 경로의 해설·보상 요약 (스포일러 쉴드 규칙 적용: 도달한 단계만 표시) */
function PathSummary({ kase, api }: { kase: BoardCase; api: ReturnType<typeof useCaseBoard> }) {
  const steps = kase.nodes
    .filter((n) => api.path.has(n.id))
    .sort((a, b) => chainDepth(kase, a.id) - chainDepth(kase, b.id))
  if (steps.length === 0) return null
  return (
    <section aria-label="내 선택 경로 요약" className="bg-card space-y-2 rounded-2xl border p-3">
      <h2 className="text-sm font-semibold">내 선택 경로</h2>
      <ol className="space-y-2">
        {steps.map((n, i) => (
          <li key={n.id} className="flex gap-3 text-sm">
            <span className="bg-brand-gradient grid size-5 shrink-0 place-items-center rounded-full text-[10px] font-bold text-white tabular-nums">{i + 1}</span>
            <div className="min-w-0 space-y-0.5">
              <p className="font-medium">{n.type === "choice" && n.choiceLabel ? n.choiceLabel : n.title}</p>
              {n.outcome ? <p className="text-muted-foreground text-xs leading-relaxed">{n.outcome}</p> : null}
              {n.reward ? <p className="text-xs text-amber-700 dark:text-amber-300">보상: {n.reward}</p> : null}
            </div>
          </li>
        ))}
      </ol>
    </section>
  )
}
function chainDepth(kase: BoardCase, id: string): number {
  const by = new Map(kase.nodes.map((n) => [n.id, n]))
  let d = 0
  let cur = by.get(id)
  while (cur?.parentId && by.has(cur.parentId) && d < 500) {
    d++
    cur = by.get(cur.parentId)
  }
  return d
}

export function CaseBoard({ kase }: { kase: BoardCase }) {
  const hydrated = useHydrated()
  const desktop = useIsDesktop()
  const api = useCaseBoard(kase)

  return (
    <div className="space-y-4">
      <div className="bg-card flex flex-wrap items-center justify-between gap-3 rounded-2xl border p-3">
        <label className="flex cursor-pointer items-center gap-2 text-sm font-medium">
          {api.spoilerUnlocked ? <EyeIcon className="size-4" /> : <EyeOffIcon className="text-primary size-4" />}
          스포일러 전체 보기
          <Switch checked={api.spoilerUnlocked} onCheckedChange={(v) => api.setNote({ spoiler_unlocked: v })} aria-label="스포일러 전체 보기" />
        </label>
        <div className="text-muted-foreground flex items-center gap-3 text-xs tabular-nums">
          <span className="flex items-center gap-1"><TrophyIcon className="size-3.5" /> 엔딩 {api.progress.reached}/{api.progress.total}</span>
          <Button variant="ghost" size="sm" onClick={api.resetProgress} disabled={Object.keys(api.states).length === 0}>
            <RotateCcwIcon className="size-3.5" /> 탐색 기록 초기화
          </Button>
        </div>
      </div>
      <p className="text-muted-foreground text-xs leading-relaxed">
        기본은 스포일러 보호 상태예요. 지나온 단계를 선택하면 다음 분기가 열리고, 다른 선택지를 골라도 이전에 탐색한 분기 기록은 &lsquo;탐색함&rsquo;으로 남습니다.
      </p>

      {!hydrated ? (
        <div className="bg-muted h-80 animate-pulse rounded-2xl" />
      ) : desktop ? (
        <>
          <CaseFlow kase={kase} api={api} />
          <ClueTray clues={kase.clues} api={api} />
        </>
      ) : (
        <>
          <FlowTimeline kase={kase} api={api} />
          <ClueTray clues={kase.clues} api={api} className="bg-card/95 sticky bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-20 shadow-lg backdrop-blur" />
        </>
      )}
      <PathSummary kase={kase} api={api} />
      <CaseNotes api={api} />
    </div>
  )
}
