"use client"

import { useState, type ReactNode } from "react"

import { cn } from "@/lib/utils"

type Props = {
  src: string
  alt: string
  /** contain: 전신 스플래시 등 잘림 없이 표시 / cover: 1:1 초상화·배너 꽉 채움 */
  fit?: "cover" | "contain"
  imgClassName?: string
  /** 이미지 로드 실패 시에만 노출할 폴백 콘텐츠 */
  fallback: ReactNode
}

/**
 * 투명 PNG 컷아웃도 자연스럽게 어우러지도록, 이미지가 정상 표시될 때는
 * 뒤에 거대한 이니셜 폴백이 비치지 않게 숨기고 로드 실패 시에만 폴백을 렌더한다.
 */
export function ArtImage({ src, alt, fit = "cover", imgClassName, fallback }: Props) {
  const [failed, setFailed] = useState(false)
  if (failed) return <>{fallback}</>
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={alt}
      loading="lazy"
      decoding="async"
      onError={() => setFailed(true)}
      className={cn(
        "relative z-[1] size-full transition-transform duration-300 ease-out",
        fit === "contain"
          ? "object-contain object-bottom drop-shadow-[0_10px_22px_rgba(15,23,42,0.18)]"
          : "object-cover object-[50%_14%] drop-shadow-[0_4px_12px_rgba(15,23,42,0.14)]",
        imgClassName,
      )}
    />
  )
}
