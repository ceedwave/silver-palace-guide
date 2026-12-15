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
      className="glass pb-safe fixed inset-x-0 bottom-0 z-40 border-t shadow-[inset_0_1px_0_var(--surface-highlight)] md:hidden"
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
                  "relative flex h-16 flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors",
                  active ? "text-primary" : "text-muted-foreground",
                )}
              >
                {active ? (
                  <span
                    aria-hidden
                    className="bg-primary absolute top-0 left-1/2 h-0.5 w-8 -translate-x-1/2 rounded-full shadow-[0_0_8px_var(--primary)]"
                  />
                ) : null}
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
