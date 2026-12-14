import { Suspense } from "react"

import { BrandLogo } from "@/components/layout/brand-logo"
import { CommandSearch } from "@/components/search/command-search"
import { UserMenu } from "@/components/layout/user-menu"
import { ThemeToggle } from "@/components/theme-toggle"
import { Skeleton } from "@/components/layout/skeleton"
import type { SearchEntry } from "@/lib/data/queries"

export function TopBar({ searchIndex }: { searchIndex: SearchEntry[] }) {
  return (
    <header className="bg-background/80 sticky top-0 z-20 flex h-16 items-center gap-3 border-b px-4 backdrop-blur md:px-8">
      <BrandLogo className="md:hidden" />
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
