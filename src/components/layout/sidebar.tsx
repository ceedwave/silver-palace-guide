"use client"

import { PanelLeftCloseIcon, XIcon } from "lucide-react"
import Link from "next/link"
import { usePathname } from "next/navigation"

import { BrandLogo } from "@/components/layout/brand-logo"
import { isNavActive, MAIN_NAV, SUB_NAV } from "@/components/layout/nav-items"
import { useSidebar } from "@/components/layout/sidebar-context"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

/** 좌측 메뉴 사이드바 (PC: 접기/펼치기 가능 고정 패널 · 모바일: 슬라이드 드로어) */
export function Sidebar() {
  const pathname = usePathname()
  const { desktopOpen, toggleDesktop, mobileOpen, setMobileOpen } = useSidebar()
  const closeMobile = () => setMobileOpen(false)

  return (
    <>
      {mobileOpen ? (
        <div
          aria-hidden
          onClick={closeMobile}
          className="fixed inset-0 z-40 bg-black/50 backdrop-blur-xs md:hidden"
        />
      ) : null}
      <aside
        id="main-sidebar"
        className={cn(
          "bg-sidebar text-sidebar-foreground border-sidebar-border fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r transition-transform duration-200 ease-out md:z-30",
          mobileOpen ? "translate-x-0 shadow-2xl" : "-translate-x-full",
          desktopOpen ? "md:translate-x-0 md:shadow-none" : "md:-translate-x-full md:shadow-none",
        )}
      >
        <div className="flex h-16 items-center justify-between gap-2 px-4">
          <BrandLogo />
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={closeMobile}
            aria-label="메뉴 닫기"
            title="메뉴 닫기"
            className="shrink-0 md:hidden"
          >
            <XIcon className="size-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={toggleDesktop}
            aria-label="사이드바 접기"
            title="사이드바 접기 (⌘B)"
            className="hidden shrink-0 md:inline-flex"
          >
            <PanelLeftCloseIcon className="size-4" />
          </Button>
        </div>
        <nav aria-label="메인 메뉴" className="flex flex-1 flex-col gap-1 overflow-y-auto px-3 py-2">
          {MAIN_NAV.map(({ href, label, icon: Icon }) => {
            const active = isNavActive(pathname, href)
            return (
              <Link
                key={href}
                href={href}
                onClick={closeMobile}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                  active
                    ? "bg-sidebar-accent text-sidebar-accent-foreground"
                    : "text-muted-foreground hover:bg-sidebar-accent/60 hover:text-sidebar-foreground",
                )}
              >
                <Icon className="size-4" />
                {label}
              </Link>
            )
          })}
          <p className="text-muted-foreground mt-4 px-3 text-[11px] font-semibold tracking-wide">도감</p>
          {SUB_NAV.map(({ href, label, icon: Icon }) => {
            const active = isNavActive(pathname, href)
            return (
              <Link
                key={href}
                href={href}
                onClick={closeMobile}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                  active
                    ? "bg-sidebar-accent text-sidebar-accent-foreground"
                    : "text-muted-foreground hover:bg-sidebar-accent/60 hover:text-sidebar-foreground",
                )}
              >
                <Icon className="size-4" />
                {label}
              </Link>
            )
          })}
        </nav>
        <p className="text-muted-foreground px-5 py-4 text-xs">비공식 팬 가이드북</p>
      </aside>
    </>
  )
}
