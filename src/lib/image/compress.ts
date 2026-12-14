/**
 * 브라우저 단 이미지 리사이징 + WebP 변환 (외부 의존성 없이 canvas 사용).
 * 긴 변을 maxSize 이하로 축소(확대는 하지 않음)하고 image/webp로 인코딩한다.
 */
export async function compressToWebp(
  file: File,
  { maxSize = 1024, quality = 0.85 }: { maxSize?: number; quality?: number } = {},
): Promise<{ blob: Blob; width: number; height: number }> {
  if (!file.type.startsWith("image/")) throw new Error("이미지 파일만 업로드할 수 있습니다.")
  if (file.size > 20 * 1024 * 1024) throw new Error("원본 이미지는 20MB 이하만 지원합니다.")

  const bitmap = await createImageBitmap(file)
  try {
    const scale = Math.min(1, maxSize / Math.max(bitmap.width, bitmap.height))
    const width = Math.max(1, Math.round(bitmap.width * scale))
    const height = Math.max(1, Math.round(bitmap.height * scale))

    const canvas = document.createElement("canvas")
    canvas.width = width
    canvas.height = height
    const ctx = canvas.getContext("2d")
    if (!ctx) throw new Error("이미지 처리를 지원하지 않는 브라우저입니다.")
    ctx.imageSmoothingQuality = "high"
    ctx.drawImage(bitmap, 0, 0, width, height)

    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/webp", quality))
    if (!blob || blob.type !== "image/webp") throw new Error("WebP 변환에 실패했습니다. (브라우저 미지원)")
    return { blob, width, height }
  } finally {
    bitmap.close()
  }
}
