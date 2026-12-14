"use client"

import {
  BookOpenText,
  FileJson,
  Bot,
  Flag,
  Gem,
  LayoutDashboard,
  Package,
  Search,
  Sparkles,
  Ticket,
  Users,
  UsersRound,
} from "lucide-react"
import Link from "next/link"
import { usePathname } from "next/navigation"

import { cn } from "@/lib/utils"

export const ADMIN_NAV = [
  { href: "/admin", label: "대시보드", icon: LayoutDashboard },
  { href: "/admin/characters", label: "캐릭터", icon: Users },
  { href: "/admin/motives", label: "동기 카드", icon: Sparkles },
  { href: "/admin/materials", label: "육성 재화", icon: Package },
  { href: "/admin/gear", label: "장비·계시·촉매", icon: Gem },
  { href: "/admin/parties", label: "파티 프리셋", icon: UsersRound },
  { href: "/admin/cases", label: "사건·분기", icon: Search },
  { href: "/admin/codes", label: "코드·배너·용어", icon: Ticket },
  { href: "/admin/review", label: "자동화 검수", icon: Bot },
  { href: "/admin/reports", label: "오류 제보", icon: Flag },
  { href: "/admin/import-export", label: "임포트/백업", icon: FileJson },
] as const

export function AdminNav() {
  const pathname = usePathname()
  return (
    <nav aria-label="관리자 메뉴" className="-mx-4 overflow-x-auto px-4 md:mx-0 md:overflow-visible md:px-0">
      <ul className="flex gap-1 md:flex-col">
        {ADMIN_NAV.map(({ href, label, icon: Icon }) => {
          const active = href === "/admin" ? pathname === href : pathname.startsWith(href)
          return (
            <li key={href}>
              <Link
                href={href}
                className={cn(
                  "flex items-center gap-2 rounded-lg px-3 py-2 text-sm whitespace-nowrap transition-colors",
                  active ? "bg-accent text-accent-foreground font-semibold" : "text-muted-foreground hover:bg-muted hover:text-foreground",
                )}
              >
                <Icon className="size-4" />
                {label}
              </Link>
            </li>
          )
        })}
        <li className="md:mt-4">
          <Link href="/" className="text-muted-foreground hover:text-foreground flex items-center gap-2 rounded-lg px-3 py-2 text-xs whitespace-nowrap">
            <BookOpenText className="size-4" />
            가이드북으로
          </Link>
        </li>
      </ul>
    </nav>
  )
}
