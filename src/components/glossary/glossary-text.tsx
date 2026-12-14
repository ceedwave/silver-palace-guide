"use client"

import { Fragment, useMemo } from "react"

import { useGlossary } from "@/components/glossary/glossary-provider"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { cn } from "@/lib/utils"

/**
 * 본문 속 고유 용어(용어사전 `glossary_terms`)에 점선 밑줄 + 설명 팝오버를 붙인다.
 * 같은 문단 안에서 같은 용어는 처음 한 번만 강조한다. 탭/호버/키보드 모두 동작(Popover).
 */
export function GlossaryText({ children, className }: { children: string | null | undefined; className?: string }) {
  const { re, map } = useGlossary()
  const text = children ?? ""

  const nodes = useMemo(() => {
    if (!re || !text) return [text]
    const seen = new Set<string>()
    return text.split(re).map((part, i) => {
      const entry = i % 2 === 1 ? map.get(part.toLowerCase()) : undefined
      if (!entry || seen.has(entry.term_ko)) return <Fragment key={i}>{part}</Fragment>
      seen.add(entry.term_ko)
      return (
        <Popover key={i}>
          <PopoverTrigger asChild>
            <button
              type="button"
              className="decoration-primary/60 hover:decoration-primary cursor-help underline decoration-dotted underline-offset-4"
            >
              {part}
            </button>
          </PopoverTrigger>
          <PopoverContent className="w-72 text-sm">
            <p className="font-semibold">
              {entry.term_ko}
              {entry.term_en ? <span className="text-muted-foreground ml-1 text-xs font-normal">{entry.term_en}</span> : null}
            </p>
            <p className="text-muted-foreground mt-1 leading-relaxed">{entry.short_desc}</p>
          </PopoverContent>
        </Popover>
      )
    })
  }, [re, map, text])

  return <span className={cn(className)}>{nodes}</span>
}
