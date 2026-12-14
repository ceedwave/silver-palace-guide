"use client"

import { BookOpenIcon, SearchIcon, SwordsIcon, TagIcon, UserRoundIcon } from "lucide-react"
import { useRouter } from "next/navigation"
import { useCallback, useEffect, useMemo, useRef, useState } from "react"

import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog"
import { cn } from "@/lib/utils"
import type { SearchEntry } from "@/lib/data/queries"

const KIND_META = {
  character: { label: "캐릭터", icon: UserRoundIcon },
  motive: { label: "동기 카드", icon: BookOpenIcon },
  party: { label: "추천 파티", icon: SwordsIcon },
  term: { label: "용어", icon: TagIcon },
} as const

const norm = (s: string) => s.normalize("NFC").toLowerCase().replace(/\s+/g, "")

/** 점수: 완전일치 > 접두 > 부분(이름) > 부분(별칭/영문) */
function score(entry: SearchEntry, q: string): number {
  let best = 0
  entry.keys.forEach((key, i) => {
    const k = norm(key)
    if (!k) return
    const s = k === q ? 100 : k.startsWith(q) ? 80 : k.includes(q) ? 60 : 0
    best = Math.max(best, s - (i === 0 ? 0 : 5))
  })
  return best
}

export function CommandSearch({ index }: { index: SearchEntry[] }) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState("")
  const [active, setActive] = useState(0)
  const listRef = useRef<HTMLUListElement>(null)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault()
        setOpen((v) => !v)
      }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [])

  const results = useMemo(() => {
    const q = norm(query)
    if (!q) return index.filter((e) => e.kind === "character").slice(0, 8)
    return index
      .map((e) => ({ e, s: score(e, q) }))
      .filter((x) => x.s > 0)
      .sort((a, b) => b.s - a.s)
      .slice(0, 20)
      .map((x) => x.e)
  }, [index, query])

  const go = useCallback(
    (entry: SearchEntry) => {
      setOpen(false)
      router.push(entry.href)
    },
    [router],
  )

  useEffect(() => {
    listRef.current?.querySelector<HTMLElement>(`[data-idx="${active}"]`)?.scrollIntoView({ block: "nearest" })
  }, [active])

  function onKeyDown(e: React.KeyboardEvent) {
    if (e.key === "ArrowDown") {
      e.preventDefault()
      setActive((i) => Math.min(i + 1, results.length - 1))
    } else if (e.key === "ArrowUp") {
      e.preventDefault()
      setActive((i) => Math.max(i - 1, 0))
    } else if (e.key === "Enter" && results[active] && !e.nativeEvent.isComposing) {
      e.preventDefault()
      go(results[active])
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="text-muted-foreground bg-card hover:border-primary/40 hidden h-9 w-full max-w-sm items-center gap-2 rounded-lg border px-3 text-sm transition-colors md:flex"
        aria-label="통합 검색 열기"
      >
        <SearchIcon className="size-4" />
        캐릭터·파티·용어 검색
        <kbd className="bg-muted ml-auto rounded px-1.5 py-0.5 text-[10px] font-medium">⌘K</kbd>
      </button>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="text-muted-foreground hover:bg-accent flex size-9 items-center justify-center rounded-lg md:hidden"
        aria-label="통합 검색 열기"
      >
        <SearchIcon className="size-5" />
      </button>

      <Dialog
        open={open}
        onOpenChange={(v) => {
          setOpen(v)
          if (!v) {
            setQuery("")
            setActive(0)
          }
        }}
      >
        <DialogContent showCloseButton={false} className="top-[15%] translate-y-0 gap-0 p-0 sm:max-w-lg">
          <DialogTitle className="sr-only">통합 검색</DialogTitle>
          <DialogDescription className="sr-only">캐릭터, 별칭, 동기 카드, 파티, 용어를 검색합니다.</DialogDescription>
          <div className="flex items-center gap-2 border-b px-3">
            <SearchIcon className="text-muted-foreground size-4 shrink-0" />
            <input
              autoFocus
              value={query}
              onChange={(e) => {
                setQuery(e.target.value)
                setActive(0)
              }}
              onKeyDown={onKeyDown}
              placeholder="이름, 별칭, 파티, 용어 검색"
              className="placeholder:text-muted-foreground h-12 w-full bg-transparent text-sm outline-none"
              aria-label="검색어"
            />
          </div>
          <ul ref={listRef} role="listbox" className="max-h-80 overflow-y-auto p-1.5">
            {results.length === 0 ? (
              <li className="text-muted-foreground px-3 py-8 text-center text-sm">검색 결과가 없습니다.</li>
            ) : (
              results.map((entry, i) => {
                const { label, icon: Icon } = KIND_META[entry.kind]
                return (
                  <li key={`${entry.kind}-${entry.href}`} role="option" aria-selected={i === active} data-idx={i}>
                    <button
                      type="button"
                      onClick={() => go(entry)}
                      onMouseMove={() => setActive(i)}
                      className={cn(
                        "flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm",
                        i === active && "bg-accent text-accent-foreground",
                      )}
                    >
                      <Icon className="text-muted-foreground size-4 shrink-0" />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-medium">{entry.title}</span>
                        {entry.sub ? <span className="text-muted-foreground block truncate text-xs">{entry.sub}</span> : null}
                      </span>
                      <span className="text-muted-foreground shrink-0 text-[11px]">{label}</span>
                    </button>
                  </li>
                )
              })
            )}
          </ul>
        </DialogContent>
      </Dialog>
    </>
  )
}
