import { z } from "zod"

export const SLUG_RE = /^[a-z0-9][a-z0-9_-]*$/

export const uuid = z.guid("올바른 ID 형식이 아닙니다.")

export const slug = z
  .string()
  .trim()
  .min(1, "slug를 입력해 주세요.")
  .max(120)
  .regex(SLUG_RE, "slug는 영문 소문자·숫자·-·_만 사용할 수 있습니다.")

export const requiredText = (max = 500) => z.string().trim().min(1, "필수 항목입니다.").max(max)

/** 빈 문자열/undefined → null */
export const optionalText = (max = 2000) =>
  z
    .string()
    .trim()
    .max(max)
    .nullish()
    .transform((v) => (v ? v : null))

export const textArray = z
  .array(z.string().trim().min(1).max(200))
  .max(100)
  .default([])
  .transform((arr) => [...new Set(arr)])

export const uuidArray = z
  .array(uuid)
  .max(200)
  .default([])
  .transform((arr) => [...new Set(arr)])

export const isoDateTime = z.iso.datetime({ offset: true, message: "올바른 날짜/시각이 아닙니다." })
export const optionalDateTime = isoDateTime.nullish().transform((v) => v ?? null)

export const optionalInt = (min: number, max: number) =>
  z.number().int().min(min).max(max).nullish().transform((v) => v ?? null)

export const contentStatus = z.enum(["draft", "pending_review", "published", "archived"])
export const reactorElement = z.enum(["fulmen", "ignis", "glacies", "gravitas", "radiatio", "alba", "ferrugo"])
export const combatRole = z.enum(["dps", "suppressor", "support", "healer"])
export const identityType = z.enum(["hero", "guardian", "outlaw", "savior", "victim", "witness"])
export const partyTierType = z.enum(["biS", "alternative", "budget"])
export const reportStatus = z.enum(["open", "in_progress", "resolved", "dismissed"])
export const storyCaseType = z.enum(["main", "side", "character", "event"])
export const storyNodeType = z.enum(["scene", "choice", "deduction", "ending"])
export const clueType = z.enum(["evidence", "testimony", "document", "suspect"])

/** 상태 워크플로우 + 예약 공개 + 패치 버전 (characters / motives / party_presets / story_cases) */
export const publishMeta = {
  status: contentStatus.default("draft"),
  publish_at: optionalDateTime,
  patch_version: z.string().trim().min(1).max(20).default("1.0"),
  external_key: optionalText(200),
}

/** JSON 컬럼: 객체 */
export const jsonObject = z.record(z.string(), z.unknown())

export const idParam = z.object({ id: uuid })
