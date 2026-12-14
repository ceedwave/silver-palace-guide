import type { AutomationSource } from "@/lib/automation/sources"
import { buildResponseSchema, TABLE_SPECS } from "@/lib/automation/schema"

export const DEFAULT_GEMINI_MODEL = "gemini-2.5-flash"

export type GeminiConfig = { apiKey: string; model: string }

export function readGeminiConfig(env: Record<string, string | undefined> = process.env): GeminiConfig | null {
  const apiKey = env.GEMINI_API_KEY?.trim()
  if (!apiKey) return null
  return { apiKey, model: env.GEMINI_MODEL?.trim() || DEFAULT_GEMINI_MODEL }
}

export function buildSystemPrompt(source: AutomationSource): string {
  const labels = source.tables.map((t) => `${t}(${TABLE_SPECS[t]?.label ?? t})`).join(", ")
  return [
    "너는 모바일 게임《실버 팰리스》 비공식 가이드북의 데이터 추출기다.",
    "주어진 본문에서 게임 마스터 데이터의 '신규'이거나 '변경된' 항목만 JSON으로 추출한다.",
    `추출 가능한 테이블: ${labels}. 스키마에 없는 필드는 만들지 않는다.`,
    "본문에 근거가 없는 값은 추측하지 말고 필드를 생략한다. slug는 영문 소문자·숫자·-·_ 로 만든다.",
    "신분은 hero/guardian/outlaw/savior/victim/witness 중 하나만, 촉매는 슬롯당 3개 이하·파티 합계 14코스트 이하로 구성한다.",
    "파티·사건에서 캐릭터·촉매는 slug로만 참조한다. 해당 항목이 없으면 빈 배열을 반환한다.",
    source.hint ?? "",
  ]
    .filter(Boolean)
    .join("\n")
}

/** Gemini REST generateContent 요청 본문 (SDK 의존성 없음) */
export function buildGeminiRequest(source: AutomationSource, text: string) {
  return {
    systemInstruction: { parts: [{ text: buildSystemPrompt(source) }] },
    contents: [{ role: "user", parts: [{ text: `출처: ${source.name}\n\n본문:\n${text}` }] }],
    generationConfig: {
      temperature: 0,
      responseMimeType: "application/json",
      responseSchema: buildResponseSchema(source.tables),
    },
  }
}

export function geminiEndpoint(model: string) {
  return `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`
}

export class GeminiError extends Error {
  readonly status?: number
  constructor(message: string, status?: number) {
    super(message)
    this.name = "GeminiError"
    this.status = status
  }
}

/** 응답에서 JSON 텍스트를 꺼내 객체로 파싱 */
export function parseGeminiResponse(json: unknown): Record<string, unknown> {
  const root = json as {
    candidates?: { finishReason?: string; content?: { parts?: { text?: string }[] } }[]
    promptFeedback?: { blockReason?: string }
  }
  if (root?.promptFeedback?.blockReason) throw new GeminiError(`요청이 차단되었습니다: ${root.promptFeedback.blockReason}`)
  const cand = root?.candidates?.[0]
  const text = cand?.content?.parts?.map((p) => p.text ?? "").join("") ?? ""
  if (!text) throw new GeminiError(`빈 응답입니다${cand?.finishReason ? ` (finishReason=${cand.finishReason})` : ""}.`)
  if (cand?.finishReason === "MAX_TOKENS") throw new GeminiError("응답이 길이 제한으로 잘렸습니다.")
  try {
    const parsed = JSON.parse(text)
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error("not object")
    return parsed as Record<string, unknown>
  } catch {
    throw new GeminiError("응답이 유효한 JSON 객체가 아닙니다.")
  }
}

export type FetchLike = (url: string, init: RequestInit) => Promise<Response>

export async function extractWithGemini(
  cfg: GeminiConfig,
  source: AutomationSource,
  text: string,
  fetchImpl: FetchLike = fetch,
): Promise<Record<string, unknown>> {
  const body = JSON.stringify(buildGeminiRequest(source, text))
  let lastErr: unknown
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const res = await fetchImpl(geminiEndpoint(cfg.model), {
        method: "POST",
        headers: { "content-type": "application/json", "x-goog-api-key": cfg.apiKey },
        body,
        signal: AbortSignal.timeout(90_000),
      })
      if (res.status === 429 || res.status >= 500) throw new GeminiError(`Gemini API ${res.status}`, res.status)
      if (!res.ok) throw new GeminiError(`Gemini API 오류 ${res.status}`, res.status)
      return parseGeminiResponse(await res.json())
    } catch (e) {
      lastErr = e
      const retryable = !(e instanceof GeminiError) || (e.status !== undefined && (e.status === 429 || e.status >= 500))
      if (!retryable || attempt === 1) break
      await new Promise((r) => setTimeout(r, 1500))
    }
  }
  throw lastErr instanceof Error ? lastErr : new GeminiError("Gemini 호출 실패")
}
