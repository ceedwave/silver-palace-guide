import { ImageResponse } from "next/og"

/**
 * PWA/파비콘 공용 아이콘 렌더러 (바이너리 에셋 없이 빌드 시 PNG 생성).
 * maskable은 안전 영역(80%)을 고려해 글자를 작게 그리고 모서리를 채운다.
 */
export function renderAppIcon(size: number, { maskable = false }: { maskable?: boolean } = {}) {
  const fontSize = Math.round(size * (maskable ? 0.32 : 0.42))
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "linear-gradient(135deg, #8b5cf6 0%, #6366f1 100%)",
          borderRadius: maskable ? 0 : Math.round(size * 0.22),
          color: "#ffffff",
          fontSize,
          fontWeight: 700,
          letterSpacing: -fontSize * 0.04,
        }}
      >
        SP
      </div>
    ),
    { width: size, height: size },
  )
}
