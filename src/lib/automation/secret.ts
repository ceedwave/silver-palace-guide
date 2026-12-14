import { createHash, timingSafeEqual } from "node:crypto"

/** 길이와 무관하게 상수 시간 비교 — SHA-256 다이제스트(32바이트 고정)끼리 비교해 RangeError를 원천 차단 */
export function secretMatches(provided: string, expected: string): boolean {
  const a = createHash("sha256").update(provided, "utf8").digest()
  const b = createHash("sha256").update(expected, "utf8").digest()
  return timingSafeEqual(a, b)
}

/** `Authorization: Bearer <secret>` 또는 지정 헤더에서 비밀값 추출 */
export function extractSecret(headers: { get(name: string): string | null }, headerName: string): string {
  const auth = headers.get("authorization")
  if (auth?.toLowerCase().startsWith("bearer ")) return auth.slice(7).trim()
  return headers.get(headerName)?.trim() ?? ""
}

export type SecretCheck = "ok" | "unconfigured" | "unauthorized"

export function checkSecret(expected: string | undefined, provided: string): SecretCheck {
  if (!expected) return "unconfigured"
  if (!provided || !secretMatches(provided, expected)) return "unauthorized"
  return "ok"
}
