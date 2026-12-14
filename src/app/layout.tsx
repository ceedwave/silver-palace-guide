import type { Metadata, Viewport } from "next"
import localFont from "next/font/local"

import { ThemeProvider } from "@/components/theme-provider"
import { Toaster } from "@/components/ui/sonner"
import { TooltipProvider } from "@/components/ui/tooltip"
import { getSiteUrl } from "@/lib/env"
import "./globals.css"

const pretendard = localFont({
  src: "../../node_modules/pretendard/dist/web/variable/woff2/PretendardVariable.woff2",
  variable: "--font-pretendard",
  weight: "45 920",
  display: "swap",
})

export const metadata: Metadata = {
  metadataBase: new URL(getSiteUrl() ?? "http://localhost:3000"),
  title: {
    default: "실버 팰리스 가이드북",
    template: "%s | 실버 팰리스 가이드북",
  },
  description: "《실버 팰리스》 캐릭터·동기 카드·파티·촉매 14코스트·추리 수첩을 한눈에 정리한 비공식 가이드북",
  applicationName: "실버 팰리스 가이드북",
  appleWebApp: { capable: true, title: "실버팰리스", statusBarStyle: "default" },
  formatDetection: { telephone: false },
}

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f8fafc" },
    { media: "(prefers-color-scheme: dark)", color: "#0f172a" },
  ],
  viewportFit: "cover",
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko" className={`${pretendard.variable} h-full antialiased`} suppressHydrationWarning>
      <body className="min-h-full">
        <ThemeProvider>
          <TooltipProvider>
            {children}
            <Toaster richColors position="top-center" />
          </TooltipProvider>
        </ThemeProvider>
      </body>
    </html>
  )
}
