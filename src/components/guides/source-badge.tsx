import { ExternalLinkIcon } from "lucide-react"

import type { SourceKind } from "@/lib/content/updates"
import { cn } from "@/lib/utils"

const STYLE: Record<SourceKind, string> = {
  "공식 공지": "border-primary/40 bg-primary/10 text-primary",
  "인게임 공지": "border-sky-500/40 bg-sky-500/10 text-sky-700 dark:text-sky-300",
  "체험 보도": "border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300",
  "커뮤니티 정리": "border-border bg-muted text-muted-foreground",
}

/** 출처 성격 배지 (ADR-003) — 원문 링크를 새 탭으로 연다 */
export function SourceBadge({ source, url, className }: { source: SourceKind; url: string; className?: string }) {
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      title={`${source} 원문 보기`}
      className={cn(
        "relative z-[6] inline-flex shrink-0 items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium whitespace-nowrap transition-opacity hover:opacity-80",
        STYLE[source],
        className,
      )}
    >
      {source}
      <ExternalLinkIcon aria-hidden className="size-3" />
    </a>
  )
}
