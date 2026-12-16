import { Suspense } from "react"

import { GlossaryProvider } from "@/components/glossary/glossary-provider"
import { BottomTabBar } from "@/components/layout/bottom-tab-bar"
import { Sidebar } from "@/components/layout/sidebar"
import { SidebarProvider, SidebarShell } from "@/components/layout/sidebar-context"
import { SyncProvider } from "@/components/sync/sync-provider"
import { SiteFooter } from "@/components/layout/site-footer"
import { TopBar } from "@/components/layout/top-bar"
import { getGlossary, getSearchIndex } from "@/lib/data/queries"

/** 유저 가이드북 영역: PC 좌측 여닫이 사이드바 / 모바일 드로어 + 하단 5탭. 용어사전·검색 인덱스는 캐시된 공개 데이터 */
export default async function PublicLayout({ children }: LayoutProps<"/">) {
  const [glossary, searchIndex] = await Promise.all([getGlossary(), getSearchIndex()])
  return (
    <GlossaryProvider terms={glossary}>
      <SyncProvider>
        <SidebarProvider>
          <SidebarShell>
            <Suspense fallback={null}>
              <Sidebar />
            </Suspense>
            <div className="bg-ambient flex min-h-dvh flex-col pb-[calc(4rem+env(safe-area-inset-bottom))] md:pb-0">
              <TopBar searchIndex={searchIndex} />
              <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 md:px-8">{children}</main>
              <SiteFooter />
            </div>
            <Suspense fallback={null}>
              <BottomTabBar />
            </Suspense>
          </SidebarShell>
        </SidebarProvider>
      </SyncProvider>
    </GlossaryProvider>
  )
}
