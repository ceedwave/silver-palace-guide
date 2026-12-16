"use client"

import { createContext, useCallback, useContext, useEffect, useMemo, useState, useSyncExternalStore, type ReactNode } from "react"

import { cn } from "@/lib/utils"

const STORAGE_KEY = "sp:sidebar-open"
const listeners = new Set<() => void>()

function readDesktopOpen(): boolean {
  try {
    return window.localStorage.getItem(STORAGE_KEY) !== "0"
  } catch {
    return true
  }
}

function writeDesktopOpen(next: boolean) {
  try {
    window.localStorage.setItem(STORAGE_KEY, next ? "1" : "0")
  } catch {
    // 프라이빗 브라우징 등 저장 불가 환경 무시
  }
  listeners.forEach((cb) => cb())
}

function subscribeDesktopOpen(cb: () => void) {
  listeners.add(cb)
  const onStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY) cb()
  }
  window.addEventListener("storage", onStorage)
  return () => {
    listeners.delete(cb)
    window.removeEventListener("storage", onStorage)
  }
}

type SidebarContextValue = {
  desktopOpen: boolean
  toggleDesktop: () => void
  mobileOpen: boolean
  setMobileOpen: (open: boolean) => void
  toggleMobile: () => void
}

const SidebarContext = createContext<SidebarContextValue | null>(null)

export function SidebarProvider({ children }: { children: ReactNode }) {
  const desktopOpen = useSyncExternalStore(subscribeDesktopOpen, readDesktopOpen, () => true)
  const [mobileOpen, setMobileOpen] = useState(false)

  const toggleDesktop = useCallback(() => {
    writeDesktopOpen(!readDesktopOpen())
  }, [])

  const toggleMobile = useCallback(() => {
    setMobileOpen((prev) => !prev)
  }, [])

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMobileOpen(false)
        return
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "b") {
        const target = e.target as HTMLElement | null
        const tag = target?.tagName
        if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || target?.isContentEditable) return
        e.preventDefault()
        toggleDesktop()
      }
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [toggleDesktop])

  const value = useMemo(
    () => ({ desktopOpen, toggleDesktop, mobileOpen, setMobileOpen, toggleMobile }),
    [desktopOpen, toggleDesktop, mobileOpen, toggleMobile],
  )

  return <SidebarContext.Provider value={value}>{children}</SidebarContext.Provider>
}

export function useSidebar(): SidebarContextValue {
  const ctx = useContext(SidebarContext)
  if (!ctx) throw new Error("useSidebar는 SidebarProvider 내부에서 사용해야 합니다.")
  return ctx
}

/** PC 사이드바 열림 상태에 맞춰 좌측 여백을 부드럽게 조정하는 레이아웃 래퍼 */
export function SidebarShell({ children }: { children: ReactNode }) {
  const { desktopOpen } = useSidebar()
  return <div className={cn("min-h-dvh transition-[padding-left] duration-200 ease-out", desktopOpen ? "md:pl-64" : "md:pl-0")}>{children}</div>
}
