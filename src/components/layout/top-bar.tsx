import { Suspense } from "react"

import { SidebarToggleButton, TopBarBrand } from "@/components/layout/sidebar-toggle"
import { CommandSearch } from "@/components/search/command-search"
import { UserMenu } from "@/components/layout/user-menu"
import { ThemeToggle } from "@/components/theme-toggle"
import { Skeleton } from "@/components/layout/skeleton"
import type { SearchEntry } from "@/lib/data/queries"

export function TopBar({ searchIndex }: { searchIndex: SearchEntry[] }) {
  return (
    <header className="glass sticky top-0 z-20 flex h-16 items-center gap-3 border-b px-4 shadow-[inset_0_-1px_0_var(--surface-highlight)] md:px-8">
      <SidebarToggleButton />
      <TopBarBrand />
      <CommandSearch index={searchIndex} />
      <div className="ml-auto flex items-center gap-1">
        <ThemeToggle />
        <Suspense fallback={<Skeleton className="size-8 rounded-full" />}>
          <UserMenu />
        </Suspense>
      </div>
    </header>
  )
}
