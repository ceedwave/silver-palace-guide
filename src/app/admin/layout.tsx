import type { Metadata } from "next"
import { redirect } from "next/navigation"
import { Suspense } from "react"

import { AdminNav } from "@/components/admin/admin-nav"
import { BrandLogo } from "@/components/layout/brand-logo"
import { Skeleton } from "@/components/layout/skeleton"
import { ThemeToggle } from "@/components/theme-toggle"
import { getCurrentUser } from "@/lib/auth"

export const metadata: Metadata = { title: "관리자", robots: { index: false, follow: false } }

/** 1인 관리자 CMS — proxy.ts(1차) + 서버 재확인(2차) + DB RLS is_admin()(3차) */
export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <div className="min-h-dvh">
      <header className="bg-card flex h-14 items-center gap-3 border-b px-4 md:px-8">
        <BrandLogo />
        <span className="bg-secondary text-secondary-foreground rounded-full px-2 py-0.5 text-xs font-semibold">
          ADMIN
        </span>
        <div className="ml-auto">
          <ThemeToggle />
        </div>
      </header>
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-4 px-4 py-4 md:flex-row md:gap-8 md:px-8 md:py-6">
        <aside className="md:sticky md:top-6 md:w-48 md:shrink-0 md:self-start">
          <Suspense fallback={<Skeleton className="h-10 w-full rounded-lg md:h-96" />}>
            <AdminNav />
          </Suspense>
        </aside>
        <main className="min-w-0 flex-1">
          <Suspense fallback={<Skeleton className="h-48 w-full rounded-xl" />}>
            <AdminGate>{children}</AdminGate>
          </Suspense>
        </main>
      </div>
    </div>
  )
}

async function AdminGate({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser()
  if (!user) redirect("/login?next=/admin")
  if (user.role !== "admin") redirect("/")
  return <>{children}</>
}
