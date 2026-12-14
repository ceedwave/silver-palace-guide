import { BottomTabBar } from "@/components/layout/bottom-tab-bar"
import { Sidebar } from "@/components/layout/sidebar"
import { SiteFooter } from "@/components/layout/site-footer"
import { TopBar } from "@/components/layout/top-bar"

/** 유저 가이드북 영역: PC 좌측 사이드바 / 모바일 하단 5탭 */
export default function PublicLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="min-h-dvh md:pl-64">
      <Sidebar />
      <div className="flex min-h-dvh flex-col pb-[calc(4rem+env(safe-area-inset-bottom))] md:pb-0">
        <TopBar />
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 md:px-8">{children}</main>
        <SiteFooter />
      </div>
      <BottomTabBar />
    </div>
  )
}
