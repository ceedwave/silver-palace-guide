"use client"

import { PanelLeftCloseIcon, PanelLeftIcon, PanelLeftOpenIcon } from "lucide-react"

import { BrandLogo } from "@/components/layout/brand-logo"
import { useSidebar } from "@/components/layout/sidebar-context"
import { Button } from "@/components/ui/button"

/** 상단 바 좌측 사이드바 토글 (PC: 접기/펼치기, 모바일: 드로어 열기/닫기) */
export function SidebarToggleButton() {
  const { desktopOpen, toggleDesktop, mobileOpen, toggleMobile } = useSidebar()

  return (
    <>
      <Button
        variant="ghost"
        size="icon"
        onClick={toggleMobile}
        aria-label={mobileOpen ? "메뉴 닫기" : "메뉴 열기"}
        aria-expanded={mobileOpen}
        aria-controls="main-sidebar"
        title={mobileOpen ? "메뉴 닫기" : "메뉴 열기"}
        className="shrink-0 md:hidden"
      >
        <PanelLeftIcon className="size-4" />
      </Button>
      <Button
        variant="ghost"
        size="icon"
        onClick={toggleDesktop}
        aria-label={desktopOpen ? "사이드바 접기" : "사이드바 펼치기"}
        aria-expanded={desktopOpen}
        aria-controls="main-sidebar"
        title={desktopOpen ? "사이드바 접기 (⌘B)" : "사이드바 펼치기 (⌘B)"}
        className="hidden shrink-0 md:inline-flex"
      >
        {desktopOpen ? <PanelLeftCloseIcon className="size-4" /> : <PanelLeftOpenIcon className="size-4" />}
      </Button>
    </>
  )
}

/** 모바일에서는 항상, PC에서는 사이드바가 접혔을 때 상단 바에 브랜드 로고 표시 */
export function TopBarBrand() {
  const { desktopOpen } = useSidebar()
  return <BrandLogo className={desktopOpen ? "shrink-0 md:hidden" : "shrink-0"} />
}
