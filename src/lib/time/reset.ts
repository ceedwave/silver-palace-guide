/**
 * 일일/주간 리셋 버킷 (KST 고정, 순수 함수).
 * 가정: 일일 리셋 매일 04:00 KST, 주간 리셋 월요일 04:00 KST (게임 확정 시 상수만 수정).
 */
export const RESET_HOUR_KST = 4
const KST_OFFSET_MS = 9 * 3_600_000
const DAY_MS = 86_400_000

/** 리셋 시각 기준으로 밀어 둔 "게임 일" 시각(UTC 필드로 읽는다) */
function shifted(ms: number): Date {
  return new Date(ms + KST_OFFSET_MS - RESET_HOUR_KST * 3_600_000)
}

const pad = (n: number) => String(n).padStart(2, "0")

export function dailyBucket(ms: number): string {
  const d = shifted(ms)
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`
}

/** ISO 주차 (월요일 시작). 형식 `2026-W51` */
export function weeklyBucket(ms: number): string {
  const d = shifted(ms)
  const day = (d.getUTCDay() + 6) % 7 // 월=0
  const thursday = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - day + 3))
  const isoYear = thursday.getUTCFullYear()
  const firstThursday = new Date(Date.UTC(isoYear, 0, 4))
  const firstDay = (firstThursday.getUTCDay() + 6) % 7
  const week1Monday = Date.UTC(isoYear, 0, 4 - firstDay)
  const week = Math.floor((thursday.getTime() - 3 * DAY_MS - week1Monday) / (7 * DAY_MS)) + 1
  return `${isoYear}-W${pad(week)}`
}

export function nextDailyReset(ms: number): number {
  const d = shifted(ms)
  const startOfShiftedDay = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate())
  return startOfShiftedDay + DAY_MS - KST_OFFSET_MS + RESET_HOUR_KST * 3_600_000
}

export function nextWeeklyReset(ms: number): number {
  const d = shifted(ms)
  const day = (d.getUTCDay() + 6) % 7
  const startOfShiftedDay = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate())
  return startOfShiftedDay + (7 - day) * DAY_MS - KST_OFFSET_MS + RESET_HOUR_KST * 3_600_000
}

export type ResetKind = "daily" | "weekly" | "once"
export function currentBucket(kind: ResetKind, ms: number): string {
  return kind === "daily" ? dailyBucket(ms) : kind === "weekly" ? weeklyBucket(ms) : "once"
}

/** 저장된 완료 표시가 현재 버킷에서 유효한지 */
export function isChecked(item: { completed: boolean; reset_bucket: string | null } | undefined, kind: ResetKind, ms: number): boolean {
  if (!item?.completed) return false
  return kind === "once" || item.reset_bucket === currentBucket(kind, ms)
}

export function formatCountdown(ms: number): string {
  const s = Math.max(0, Math.floor(ms / 1000))
  const d = Math.floor(s / 86400)
  const h = Math.floor((s % 86400) / 3600)
  const m = Math.floor((s % 3600) / 60)
  const sec = s % 60
  const hms = `${pad(h)}:${pad(m)}:${pad(sec)}`
  return d > 0 ? `${d}일 ${hms}` : hms
}
