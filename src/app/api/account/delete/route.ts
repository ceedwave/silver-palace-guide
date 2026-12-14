import { NextResponse, type NextRequest } from "next/server"

import { getSiteUrl, isSupabaseConfigured } from "@/lib/env"
import { createAdminClient } from "@/lib/supabase/admin"
import { createClient } from "@/lib/supabase/server"

/**
 * 회원 탈퇴: auth.users 삭제 → profiles 및 모든 user_* 테이블 ON DELETE CASCADE.
 * issue_reports.user_id는 ON DELETE SET NULL로 익명화된다.
 */
export async function POST(request: NextRequest) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: "Supabase가 설정되지 않았습니다." }, { status: 503 })
  }

  // Origin 헤더 필수 + 동일 출처만 허용 (CSRF 방어)
  const requestOrigin = request.headers.get("origin")
  const allowedOrigin = getSiteUrl() ?? request.nextUrl.origin
  if (!requestOrigin || requestOrigin !== allowedOrigin) {
    return NextResponse.json({ error: "허용되지 않은 요청입니다." }, { status: 403 })
  }

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) {
    return NextResponse.json({ error: "로그인이 필요합니다." }, { status: 401 })
  }

  const admin = createAdminClient()
  const { error } = await admin.auth.admin.deleteUser(user.id)
  if (error) {
    return NextResponse.json({ error: "탈퇴 처리 중 오류가 발생했습니다." }, { status: 500 })
  }

  // 서버 측 세션은 이미 삭제되었으므로 로컬 쿠키만 정리한다.
  await supabase.auth.signOut({ scope: "local" })
  return NextResponse.json({ ok: true })
}
