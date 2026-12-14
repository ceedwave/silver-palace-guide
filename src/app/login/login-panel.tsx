import Link from "next/link"

import { signInWithProvider } from "@/app/auth/actions"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { isSupabaseConfigured, safeNextPath } from "@/lib/env"

const ERROR_MESSAGES: Record<string, string> = {
  config: "Supabase 환경변수가 설정되지 않아 로그인할 수 없습니다.",
  provider: "지원하지 않는 로그인 방식입니다.",
  oauth: "소셜 로그인 요청을 시작하지 못했습니다.",
  callback: "로그인 처리 중 오류가 발생했습니다. 다시 시도해 주세요.",
  naver_config: "Naver 로그인 설정이 아직 완료되지 않았습니다.",
}

export async function LoginPanel({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const params = await searchParams
  const next = safeNextPath(typeof params.next === "string" ? params.next : undefined)
  const errorKey = typeof params.error === "string" ? params.error : null
  const errorMessage = errorKey
    ? (ERROR_MESSAGES[errorKey] ?? (errorKey.startsWith("naver_") ? "Naver 로그인에 실패했습니다." : "로그인에 실패했습니다."))
    : null
  const configured = isSupabaseConfigured()

  return (
    <Card className="w-full max-w-sm">
      <CardHeader className="text-center">
        <CardTitle className="text-xl">로그인</CardTitle>
        <CardDescription>별도 회원가입 없이 소셜 계정으로 바로 시작하세요.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        {errorMessage ? (
          <p role="alert" className="bg-destructive/10 text-destructive rounded-lg px-3 py-2 text-sm">
            {errorMessage}
          </p>
        ) : null}
        {!configured ? (
          <p className="bg-muted text-muted-foreground rounded-lg px-3 py-2 text-xs">
            개발 환경: `.env.local`에 Supabase 키를 설정하면 로그인이 활성화됩니다.
          </p>
        ) : null}

        <form action={signInWithProvider}>
          <input type="hidden" name="provider" value="google" />
          <input type="hidden" name="next" value={next} />
          <Button type="submit" variant="outline" size="lg" className="w-full" disabled={!configured}>
            Google로 계속하기
          </Button>
        </form>
        <form action={signInWithProvider}>
          <input type="hidden" name="provider" value="discord" />
          <input type="hidden" name="next" value={next} />
          <Button
            type="submit"
            size="lg"
            className="w-full bg-[#5865F2] text-white hover:bg-[#5865F2]/90"
            disabled={!configured}
          >
            Discord로 계속하기
          </Button>
        </form>
        {configured ? (
          <Button asChild size="lg" className="w-full bg-[#03C75A] text-white hover:bg-[#03C75A]/90">
            {/* Route Handler로 전체 페이지 이동해야 하므로 a 태그 사용 */}
            <a href={`/api/auth/naver?next=${encodeURIComponent(next)}`}>Naver로 계속하기</a>
          </Button>
        ) : (
          <Button size="lg" className="w-full" disabled>
            Naver로 계속하기
          </Button>
        )}
      </CardContent>
      <CardFooter className="text-muted-foreground justify-center text-xs">
        <Link href="/privacy" className="hover:text-foreground underline underline-offset-2">
          개인정보 처리방침
        </Link>
        <span className="mx-2">·</span>
        <Link href="/" className="hover:text-foreground underline underline-offset-2">
          홈으로
        </Link>
      </CardFooter>
    </Card>
  )
}
