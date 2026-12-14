"use client"

import {
  ArrowRightIcon, EyeOffIcon, FlagIcon, GitBranchIcon, KeyRoundIcon, LockIcon, LockOpenIcon, MapPinIcon, MessageCircleIcon,
  PuzzleIcon, SearchIcon, SparklesIcon, TrophyIcon, type LucideIcon,
} from "lucide-react"

import { Badge } from "@/components/ui/badge"
import type { NodeStatus } from "@/lib/caseboard/logic"
import { cn } from "@/lib/utils"

export type VisualKind = "scene" | "choice" | "puzzle" | "ending"

const ICONS: Record<string, LucideIcon> = {
  search: SearchIcon, message: MessageCircleIcon, "arrow-right": ArrowRightIcon, pin: MapPinIcon, key: KeyRoundIcon,
  flag: FlagIcon, sparkles: SparklesIcon, trophy: TrophyIcon, puzzle: PuzzleIcon, branch: GitBranchIcon,
}
const DEFAULT_ICON: Record<VisualKind, LucideIcon> = { scene: MapPinIcon, choice: GitBranchIcon, puzzle: PuzzleIcon, ending: TrophyIcon }

export type CardSlot = { id: string; label: string; filled: boolean }

export type NodeCardProps = {
  kind: VisualKind
  title: string
  subtitle?: string | null
  icon?: string | null
  status: NodeStatus
  /** 스포일러 쉴드로 가려짐 */
  shielded?: boolean
  /** 퍼즐 단서가 모자라 선택 불가 */
  locked?: boolean
  /** 부모 분기가 도달되지 않아 선택 불가 */
  unreachable?: boolean
  slots?: CardSlot[]
  missable?: boolean
  reward?: string | null
  outcome?: string | null
  selectable?: boolean
  onSelect?: () => void
  onSlotClick?: (slot: CardSlot) => void
  /** 슬롯 클릭 시 결합 대기 중인 단서가 있음(강조) */
  armed?: boolean
  className?: string
  compact?: boolean
}

const STATUS_RING: Record<NodeStatus, string> = {
  active: "border-transparent ring-2 ring-[#8b5cf6] shadow-[0_0_24px_-6px_#6366f1]",
  visited: "border-[#6366f1]/50",
  unexplored: "border-dashed border-border opacity-80",
}

const KIND_SURFACE: Record<VisualKind, string> = {
  scene: "bg-card",
  choice: "bg-gradient-to-br from-violet-50 to-card dark:from-violet-950/50 dark:to-card",
  puzzle: "bg-gradient-to-br from-indigo-50 to-card dark:from-indigo-950/50 dark:to-card",
  ending: "bg-gradient-to-br from-amber-50 via-violet-50 to-card dark:from-amber-950/30 dark:via-violet-950/40 dark:to-card",
}

/** 4종 비주얼 노드(장면 / 선택지 분기 / 단서 퍼즐 / 엔딩·보상)의 공용 카드 — React Flow와 모바일 플로우가 함께 사용 */
export function NodeCard(p: NodeCardProps) {
  const Icon = (p.icon && ICONS[p.icon]) || DEFAULT_ICON[p.kind]
  const clickable = !!p.onSelect && p.selectable && !p.shielded
  const iconShape =
    p.kind === "choice" ? "rotate-45 rounded-lg" : p.kind === "ending" ? "rounded-full" : p.kind === "puzzle" ? "rounded-xl" : "rounded-2xl"

  return (
    <div
      className={cn(
        "relative w-full rounded-2xl border p-3 transition-all",
        KIND_SURFACE[p.kind],
        STATUS_RING[p.status],
        clickable && "hover:-translate-y-0.5 hover:shadow-md",
        p.className,
      )}
    >
      <div
        role={clickable ? "button" : undefined}
        tabIndex={clickable ? 0 : undefined}
        aria-label={clickable ? `${p.shielded ? "가려진 노드" : p.title} 선택` : undefined}
        onClick={clickable ? p.onSelect : undefined}
        onKeyDown={clickable ? (e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), p.onSelect?.()) : undefined}
        className={cn("flex items-start gap-3", clickable && "cursor-pointer")}
      >
        <div
          className={cn(
            "grid size-10 shrink-0 place-items-center text-white",
            iconShape,
            p.status === "active" ? "bg-brand-gradient" : p.status === "visited" ? "bg-[#6366f1]/70" : "bg-muted-foreground/40",
          )}
        >
          <Icon className={cn("size-5", p.kind === "choice" && "-rotate-45")} />
        </div>
        <div className="min-w-0 flex-1 space-y-1">
          <p className={cn("text-sm leading-snug font-semibold [text-wrap:balance]", p.shielded && "blur-sm select-none")}>
            {p.shielded ? "숨겨진 단계입니다" : p.title}
          </p>
          {p.subtitle && !p.shielded ? <p className="text-muted-foreground line-clamp-2 text-xs">{p.subtitle}</p> : null}
          {p.shielded ? (
            <p className="text-muted-foreground flex items-center gap-1 text-[11px]">
              <EyeOffIcon className="size-3" /> 스포일러 보호 중
            </p>
          ) : null}
          <div className="flex flex-wrap gap-1">
            {p.missable ? <Badge variant="secondary" className="bg-rose-100 text-[10px] text-rose-700 dark:bg-rose-950 dark:text-rose-200">놓치기 쉬움</Badge> : null}
            {p.status === "visited" ? <Badge variant="outline" className="text-[10px]">탐색함</Badge> : null}
            {p.kind === "ending" && p.status !== "unexplored" ? <Badge className="text-[10px]">엔딩 수집</Badge> : null}
            {p.unreachable && p.status === "unexplored" ? <Badge variant="outline" className="text-muted-foreground text-[10px]">이전 단계 필요</Badge> : null}
          </div>
        </div>
      </div>

      {p.kind === "puzzle" && p.slots && p.slots.length > 0 && !p.shielded ? (
        <div className="mt-3 flex flex-wrap items-center gap-1.5" key={p.locked ? "locked" : "open"}>
          <div className={cn("flex flex-wrap gap-1.5", !p.locked && "sp-unlock rounded-lg")}>
            {p.slots.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={(e) => {
                  e.stopPropagation()
                  p.onSlotClick?.(s)
                }}
                aria-label={`${s.filled ? "결합된" : "빈"} 퍼즐 슬롯: ${s.label}`}
                className={cn(
                  "relative grid h-9 w-11 place-items-center rounded-lg border-2 text-[10px] transition-colors",
                  s.filled
                    ? "border-[#8b5cf6] bg-[#8b5cf6]/15 text-[#6d28d9] dark:text-violet-200"
                    : "border-dashed border-muted-foreground/50 text-muted-foreground",
                  !s.filled && p.armed && "border-[#6366f1] bg-[#6366f1]/10 ring-2 ring-[#6366f1]/40",
                )}
              >
                <PuzzleIcon className="size-4" />
                {/* 퍼즐 조각 돌기 */}
                <span className={cn("absolute -right-1.5 top-1/2 size-2.5 -translate-y-1/2 rounded-full border-2 bg-card", s.filled ? "border-[#8b5cf6]" : "border-muted-foreground/50")} aria-hidden />
              </button>
            ))}
          </div>
          <span className="text-muted-foreground ml-1 flex items-center gap-1 text-[11px] tabular-nums">
            {p.locked ? <LockIcon className="size-3.5" /> : <LockOpenIcon className="size-3.5 text-[#6366f1]" />}
            {p.slots.filter((s) => s.filled).length}/{p.slots.length}
          </span>
        </div>
      ) : null}

      {!p.shielded && p.status !== "unexplored" && (p.outcome || p.reward) && !p.compact ? (
        <div className="text-muted-foreground mt-2 space-y-1 border-t pt-2 text-[11px] leading-relaxed">
          {p.outcome ? <p>{p.outcome}</p> : null}
          {p.reward ? <p className="text-foreground/80 flex items-start gap-1"><SparklesIcon className="mt-0.5 size-3 shrink-0 text-amber-500" />{p.reward}</p> : null}
        </div>
      ) : null}
    </div>
  )
}
