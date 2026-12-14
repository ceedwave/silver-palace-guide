import type { z } from "zod"

export type ActionResult<T = undefined> =
  | { ok: true; id?: string; data?: T; warning?: string }
  | { ok: false; error: string; fieldErrors?: Record<string, string[]> }

export function zodFail(error: z.ZodError): ActionResult<never> {
  const fieldErrors: Record<string, string[]> = {}
  for (const issue of error.issues) {
    const key = issue.path.length ? issue.path.join(".") : "_"
    ;(fieldErrors[key] ??= []).push(issue.message)
  }
  const first = error.issues[0]
  const where = first?.path.length ? `${first.path.join(".")}: ` : ""
  return { ok: false, error: `입력값을 확인해 주세요. ${where}${first?.message ?? ""}`.trim(), fieldErrors }
}

type PgLikeError = { code?: string; message?: string; details?: string | null; hint?: string | null }

/** PostgREST/Postgres 에러 → 한국어 메시지 */
export function pgErrorMessage(error: PgLikeError): string {
  switch (error.code) {
    case "23505":
      return `중복된 값이 있습니다. (slug/코드 등 UNIQUE 항목 확인) ${error.details ?? ""}`.trim()
    case "23503":
      return error.message?.includes("촉매")
        ? error.message
        : `참조 대상이 존재하지 않거나 다른 데이터가 참조 중입니다. ${error.details ?? ""}`.trim()
    case "23514":
      // validate_catalyst_plan 트리거 등은 한국어 메시지를 그대로 전달
      return error.message ?? "제약 조건 검증에 실패했습니다."
    case "22P02":
      return "잘못된 형식의 값이 포함되어 있습니다."
    case "42501":
      return "권한이 없습니다. (RLS: 관리자만 쓰기 가능)"
    case "PGRST116":
      return "대상을 찾을 수 없습니다."
    default:
      return error.message ?? "알 수 없는 오류가 발생했습니다."
  }
}
