"use client"

import { useState } from "react"

/** 에셋 이미지 오버레이 — 로드 실패 시 스스로 제거되어 아래 폴백 카드가 보인다 */
export function ArtImage({ src, alt }: { src: string; alt: string }) {
  const [failed, setFailed] = useState(false)
  if (failed) return null
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={alt}
      loading="lazy"
      decoding="async"
      onError={() => setFailed(true)}
      className="absolute inset-0 size-full object-cover"
    />
  )
}
