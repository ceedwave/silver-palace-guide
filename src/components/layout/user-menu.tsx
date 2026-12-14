import Link from "next/link"

import { UserMenuDropdown } from "@/components/layout/user-menu-dropdown"
import { Button } from "@/components/ui/button"
import { getCurrentUser } from "@/lib/auth"

/** 상단바 사용자 영역 — 세션을 읽으므로 <Suspense> 안에서 렌더링한다 */
export async function UserMenu() {
  const user = await getCurrentUser()

  if (!user) {
    return (
      <Button asChild size="sm">
        <Link href="/login">로그인</Link>
      </Button>
    )
  }

  return (
    <UserMenuDropdown
      displayName={user.displayName ?? user.email ?? "사용자"}
      avatarUrl={user.avatarUrl}
      isAdmin={user.role === "admin"}
    />
  )
}
