import type { Metadata } from "next"
import Link from "next/link"
import { Suspense } from "react"

import { DeleteAccountButton } from "@/app/(public)/my/delete-account-button"
import { signOut } from "@/app/auth/actions"
import { ChecklistPanel } from "@/components/my/checklist-panel"
import { MaterialsEditor } from "@/components/my/materials-editor"
import { RosterEditor } from "@/components/my/roster-editor"
import { SyncIndicator } from "@/components/sync/sync-indicator"
import { getCalcData } from "@/lib/data/queries"
import { PageHeader } from "@/components/layout/page-header"
import { Skeleton } from "@/components/layout/skeleton"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { getCurrentUser } from "@/lib/auth"

export const metadata: Metadata = { title: "내 정보" }

const PROVIDER_LABEL: Record<string, string> = { google: "Google", discord: "Discord", naver: "Naver" }

/** 비로그인 상태에서도 열람 가능: 숙제·내 박스·보유 재화는 localStorage로 즉시 동작하고, 로그인하면 기기 간 동기화된다 */
export default async function MyPage() {
  const { characters, materials } = await getCalcData()
  return (
    <div className="space-y-6">
      <PageHeader title="내 정보" description="보유 캐릭터 · 육성 재화 · 숙제 · 동기화 설정" />
      <Suspense fallback={<Skeleton className="h-40 w-full rounded-xl" />}>
        <AccountSection />
      </Suspense>
      <Card>
        <CardHeader>
          <CardTitle>숙제 체크리스트</CardTitle>
          <CardDescription>KST 04:00 일일 리셋 · 월요일 04:00 주간 리셋 기준입니다.</CardDescription>
        </CardHeader>
        <CardContent>
          <ChecklistPanel />
        </CardContent>
      </Card>
      <section className="space-y-3" aria-labelledby="box-heading">
        <div className="flex items-center justify-between gap-2">
          <h2 id="box-heading" className="text-lg font-semibold">내 박스</h2>
          <SyncIndicator />
        </div>
        <RosterEditor characters={characters} />
      </section>
      <section className="space-y-3" aria-labelledby="mat-heading">
        <h2 id="mat-heading" className="text-lg font-semibold">보유 재화</h2>
        <MaterialsEditor materials={materials} />
        <p className="text-muted-foreground text-xs">
          부족 재화와 필요 활력은 <Link href="/calculator" className="text-primary underline">육성 계산기</Link>에서 확인하세요.
        </p>
      </section>
    </div>
  )
}

async function AccountSection() {
  const user = await getCurrentUser()

  if (!user) {
    return (
      <Card className="border-primary/30 bg-accent/40">
        <CardHeader>
          <CardTitle>로그인하고 기기 간 동기화하기</CardTitle>
          <CardDescription>
            Google · Discord · Naver 계정으로 로그인하면 PC와 모바일에서 같은 데이터를 이어서 볼 수 있습니다.
          </CardDescription>
        </CardHeader>
        <CardFooter>
          <Button asChild>
            <Link href="/login?next=/my">로그인</Link>
          </Button>
        </CardFooter>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{user.displayName ?? "사용자"}</CardTitle>
        <CardDescription>
          {PROVIDER_LABEL[user.provider] ?? user.provider} 계정으로 로그인됨
          {user.role === "admin" ? " · 관리자" : null}
        </CardDescription>
      </CardHeader>
      <CardContent className="text-muted-foreground text-sm">
        회원 탈퇴 시 계정과 모든 동기화 데이터(보유 캐릭터·재화·숙제·추리 수첩·파티 빌드)가 즉시 영구 삭제됩니다.
      </CardContent>
      <CardFooter className="flex flex-wrap gap-2">
        <form action={signOut}>
          <Button type="submit" variant="outline">
            로그아웃
          </Button>
        </form>
        <DeleteAccountButton />
      </CardFooter>
    </Card>
  )
}
