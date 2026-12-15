"use client"

import { ThemeProvider as NextThemesProvider } from "next-themes"

/** 다크 실버 & 샴페인 골드 기본 + 쿨 실버 라이트 토글 (html.dark 클래스 전환) */
export function ThemeProvider({ children }: { children: React.ReactNode }) {
  return (
    <NextThemesProvider attribute="class" defaultTheme="dark" enableSystem={false} disableTransitionOnChange>
      {children}
    </NextThemesProvider>
  )
}
