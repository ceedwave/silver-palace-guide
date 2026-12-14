import Link from "next/link"

import { cn } from "@/lib/utils"

export function BrandLogo({ className }: { className?: string }) {
  return (
    <Link href="/" className={cn("flex items-center gap-2 font-bold tracking-tight", className)}>
      <span className="bg-brand-gradient flex size-8 items-center justify-center rounded-lg text-sm text-white shadow-sm">
        SP
      </span>
      <span className="text-base">
        실버 팰리스 <span className="text-primary">가이드</span>
      </span>
    </Link>
  )
}
