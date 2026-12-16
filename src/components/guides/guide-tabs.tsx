"use client"

import { useSearchParams } from "next/navigation"
import { Suspense, useEffect, useState, useSyncExternalStore, type ReactNode } from "react"

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"

export type GuideTab = { value: string; label: string; content: ReactNode }

const TERM_HASH = "#term-"
const TERMS_TAB = "terms"

function subscribeHash(cb: () => void) {
  window.addEventListener("hashchange", cb)
  window.addEventListener("popstate", cb)
  return () => {
    window.removeEventListener("hashchange", cb)
    window.removeEventListener("popstate", cb)
  }
}

function TabsView({ tabs, value, defaultValue, onValueChange }: { tabs: GuideTab[]; value?: string; defaultValue?: string; onValueChange?: (v: string) => void }) {
  return (
    <Tabs value={value} defaultValue={defaultValue} onValueChange={onValueChange} className="gap-4">
      <TabsList className="h-auto w-full flex-wrap justify-start">
        {tabs.map((t) => (
          <TabsTrigger key={t.value} value={t.value} className="flex-none">
            {t.label}
          </TabsTrigger>
        ))}
      </TabsList>
      {tabs.map((t) => (
        <TabsContent key={t.value} value={t.value}>
          {t.content}
        </TabsContent>
      ))}
    </Tabs>
  )
}

/** `?tab=` 쿼리 + `#term-` 해시(용어사전 탭 자동 활성화·스크롤) 동기화 */
function RoutedTabs({ tabs, defaultValue }: { tabs: GuideTab[]; defaultValue: string }) {
  const params = useSearchParams()
  const hash = useSyncExternalStore(subscribeHash, () => window.location.hash, () => "")
  // 사용자가 고른 탭은 고른 시점의 해시에 묶어 둔다 → 새 `#term-` 링크가 오면 다시 용어사전이 우선
  const [picked, setPicked] = useState<{ tab: string; hash: string } | null>(null)

  const valid = (v: string | null): v is string => v !== null && tabs.some((t) => t.value === v)
  const param = params.get("tab")
  const hashTab = hash.startsWith(TERM_HASH) ? TERMS_TAB : null
  const value = picked && picked.hash === hash ? picked.tab : (hashTab ?? (valid(param) ? param : defaultValue))

  useEffect(() => {
    if (!hashTab) return
    // 비활성 탭 콘텐츠는 마운트되지 않아 브라우저 기본 앵커 스크롤이 실패 → 탭 전환 후 직접 스크롤
    const raf = requestAnimationFrame(() => {
      const id = hash.slice(1)
      let el = document.getElementById(id)
      if (!el) {
        try {
          el = document.getElementById(`term-${encodeURIComponent(decodeURIComponent(id.slice(TERM_HASH.length - 1)))}`)
        } catch {
          el = null
        }
      }
      el?.scrollIntoView({ block: "start" })
    })
    return () => cancelAnimationFrame(raf)
  }, [hash, hashTab])

  const onValueChange = (v: string) => {
    const url = new URL(window.location.href)
    url.searchParams.set("tab", v)
    url.hash = ""
    window.history.replaceState(window.history.state, "", url)
    setPicked({ tab: v, hash: "" })
  }

  return <TabsView tabs={tabs} value={value} onValueChange={onValueChange} />
}

/** `/guides` 탭 래퍼 — useSearchParams는 Suspense 경계 안에서만 사용 (cacheComponents 정적 프리렌더) */
export function GuideTabs({ tabs, defaultValue }: { tabs: GuideTab[]; defaultValue: string }) {
  return (
    <Suspense fallback={<TabsView tabs={tabs} defaultValue={defaultValue} />}>
      <RoutedTabs tabs={tabs} defaultValue={defaultValue} />
    </Suspense>
  )
}
