import { connection, NextResponse, type NextRequest } from "next/server"

import { safeNextPath } from "@/lib/env"
import { createClient } from "@/lib/supabase/server"

/** Google / Discord OAuth 콜백: 인가 코드 → Supabase 세션 쿠키 교환 */
export async function GET(request: NextRequest) {
  // env 체크에서 조기 반환해도 빌드 시 정적 리다이렉트로 굳지 않도록 항상 요청 시점에 실행
  await connection()
  const { searchParams, origin } = request.nextUrl
  const code = searchParams.get("code")
  const next = safeNextPath(searchParams.get("next"))

  if (code) {
    try {
      const supabase = await createClient()
      const { error } = await supabase.auth.exchangeCodeForSession(code)
      if (!error) return NextResponse.redirect(new URL(next, origin))
    } catch {
      // 아래 에러 리다이렉트로 처리
    }
  }

  return NextResponse.redirect(new URL("/login?error=callback", origin))
}
