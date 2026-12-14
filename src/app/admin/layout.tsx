import type { Metadata } from "next"
import { redirect } from "next/navigation"
import { Suspense } from "react"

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
      <main className="mx-auto w-full max-w-6xl px-4 py-6 md:px-8">
        <Suspense fallback={<Skeleton className="h-48 w-full rounded-xl" />}>
          <AdminGate>{children}</AdminGate>
        </Suspense>
      </main>
    </div>
  )
}

async function AdminGate({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser()
  if (!user) redirect("/login?next=/admin")
  if (user.role !== "admin") redirect("/")
  return <>{children}</>
}
