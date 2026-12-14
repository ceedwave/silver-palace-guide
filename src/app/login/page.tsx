import type { Metadata } from "next"
import { Suspense } from "react"

import { LoginPanel } from "@/app/login/login-panel"
import { BrandLogo } from "@/components/layout/brand-logo"
import { Skeleton } from "@/components/layout/skeleton"

export const metadata: Metadata = { title: "로그인" }

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-8 px-4 py-10">
      <BrandLogo />
      {/* searchParams는 요청 시점 값이므로 await를 Suspense 안쪽 컴포넌트로 미룬다 */}
      <Suspense fallback={<Skeleton className="h-80 w-full max-w-sm rounded-xl" />}>
        <LoginPanel searchParams={searchParams} />
      </Suspense>
    </main>
  )
}
