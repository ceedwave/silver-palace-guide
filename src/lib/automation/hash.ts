import { createHash } from "node:crypto"

const ENTITIES: Record<string, string> = { "&amp;": "&", "&lt;": "<", "&gt;": ">", "&quot;": '"', "&#39;": "'", "&nbsp;": " " }

/**
 * 본문 정규화: 스크립트/스타일/주석 제거 → 태그 제거 → HTML 엔티티 → 공백 압축.
 * 광고·타임스탬프성 마크업 변화로 해시가 흔들리지 않게 텍스트만 비교한다.
 */
export function normalizeContent(raw: string): string {
  return raw
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<(script|style|noscript)[\s\S]*?<\/\1>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&(?:amp|lt|gt|quot|#39|nbsp);/g, (m) => ENTITIES[m] ?? m)
    .normalize("NFC")
    .replace(/[​-‍﻿]/g, "")
    .replace(/\s+/g, " ")
    .trim()
}

export function sha256Hex(text: string): string {
  return createHash("sha256").update(text, "utf8").digest("hex")
}

export type ChangeKind = "noop" | "changed" | "new"

/** 이전 해시와 비교: 없음 → new, 같음 → noop(LLM 호출 0원), 다름 → changed */
export function detectChange(previousHash: string | null | undefined, currentHash: string): ChangeKind {
  if (!previousHash) return "new"
  return previousHash === currentHash ? "noop" : "changed"
}
