"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"

import { BrandLogo } from "@/components/layout/brand-logo"
import { isNavActive, MAIN_NAV, SUB_NAV } from "@/components/layout/nav-items"
import { cn } from "@/lib/utils"

/** PC(md 이상) 좌측 고정 사이드바 */
export function Sidebar() {
  const pathname = usePathname()

  return (
    <aside className="bg-sidebar text-sidebar-foreground border-sidebar-border fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r md:flex">
      <div className="flex h-16 items-center px-5">
        <BrandLogo />
      </div>
      <nav aria-label="메인 메뉴" className="flex flex-1 flex-col gap-1 px-3 py-2">
        {MAIN_NAV.map(({ href, label, icon: Icon }) => {
          const active = isNavActive(pathname, href)
          return (
            <Link
              key={href}
              href={href}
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
  )
}
