"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"

import { isNavActive, MAIN_NAV } from "@/components/layout/nav-items"
import { cn } from "@/lib/utils"

/** 모바일(md 미만) 하단 5탭 바 */
export function BottomTabBar() {
  const pathname = usePathname()

  return (
    <nav
      aria-label="하단 탭"
      className="bg-card/95 pb-safe fixed inset-x-0 bottom-0 z-40 border-t backdrop-blur md:hidden"
    >
      <ul className="grid grid-cols-5">
        {MAIN_NAV.map(({ href, label, icon: Icon }) => {
          const active = isNavActive(pathname, href)
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex h-16 flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors",
                  active ? "text-primary" : "text-muted-foreground",
                )}
              >
                <Icon className={cn("size-5", active && "stroke-[2.4]")} />
                {label}
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
