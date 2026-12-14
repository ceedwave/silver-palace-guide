"use client"

import { ThemeProvider as NextThemesProvider } from "next-themes"

/** 라이트 기본 + 다크 토글 (html.dark 클래스 전환) */
export function ThemeProvider({ children }: { children: React.ReactNode }) {
  return (
    <NextThemesProvider attribute="class" defaultTheme="light" enableSystem={false} disableTransitionOnChange>
      {children}
    </NextThemesProvider>
  )
}
