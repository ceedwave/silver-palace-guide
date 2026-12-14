import { SearchIcon } from "lucide-react"
import { Suspense } from "react"

import { BrandLogo } from "@/components/layout/brand-logo"
import { UserMenu } from "@/components/layout/user-menu"
import { ThemeToggle } from "@/components/theme-toggle"
import { Skeleton } from "@/components/layout/skeleton"

export function TopBar() {
  return (
    <header className="bg-background/80 sticky top-0 z-20 flex h-16 items-center gap-3 border-b px-4 backdrop-blur md:px-8">
      <BrandLogo className="md:hidden" />
      {/* 통합 검색(Cmd/Ctrl + K)은 Phase 3에서 연결 */}
      <button
        type="button"
        disabled
        className="text-muted-foreground bg-card hidden h-9 w-full max-w-sm items-center gap-2 rounded-lg border px-3 text-sm md:flex"
        aria-label="통합 검색 (준비 중)"
      >
        <SearchIcon className="size-4" />
        캐릭터·파티·용어 검색
        <kbd className="bg-muted ml-auto rounded px-1.5 py-0.5 text-[10px] font-medium">⌘K</kbd>
      </button>
      <div className="ml-auto flex items-center gap-1">
        <ThemeToggle />
        <Suspense fallback={<Skeleton className="size-8 rounded-full" />}>
          <UserMenu />
        </Suspense>
      </div>
    </header>
  )
}
