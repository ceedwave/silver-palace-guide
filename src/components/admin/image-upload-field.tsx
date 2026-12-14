"use client"

import { ImageUp, Loader2, X } from "lucide-react"
import { useRef, useState } from "react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { ASSET_BUCKET, assetUrl, toAssetSlug, type AssetFolder } from "@/lib/assets"
import { compressToWebp } from "@/lib/image/compress"
import { createClient } from "@/lib/supabase/client"

/**
 * 이미지 업로더: 선택 → 브라우저 리사이즈 + WebP → Supabase Storage(`assets`) 업로드 → 상대 경로를 onChange로 전달.
 * 업로드는 관리자 세션의 브라우저 클라이언트로 수행하므로 Storage RLS(is_admin())가 그대로 적용된다.
 */
export function ImageUploadField({
  folder,
  slugHint,
  value,
  onChange,
  maxSize = 1024,
}: {
  folder: AssetFolder
  slugHint?: string | null
  value: string | null | undefined
  onChange: (path: string | null) => void
  maxSize?: number
}) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [uploading, setUploading] = useState(false)
  const preview = assetUrl(value)

  async function handleFile(file: File) {
    setUploading(true)
    try {
      const { blob, width, height } = await compressToWebp(file, { maxSize })
      const path = `${folder}/${toAssetSlug(slugHint ?? file.name.replace(/\.[^.]+$/, ""))}-${Date.now()}.webp`
      const supabase = createClient()
      const { error } = await supabase.storage
        .from(ASSET_BUCKET)
        .upload(path, blob, { contentType: "image/webp", cacheControl: "31536000", upsert: false })
      if (error) throw new Error(`업로드 실패: ${error.message}`)
      onChange(path)
      toast.success(`업로드 완료 (${width}×${height}, ${Math.round(blob.size / 1024)}KB WebP)`)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "업로드에 실패했습니다.")
    } finally {
      setUploading(false)
      if (inputRef.current) inputRef.current.value = ""
    }
  }

  return (
    <div className="flex items-center gap-3">
      <div className="bg-muted relative flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-lg border">
        {preview ? (
          // eslint-disable-next-line @next/next/no-img-element -- 업로드 직후 미리보기 (원격 도메인 설정 불필요)
          <img src={preview} alt="미리보기" className="size-full object-cover" />
        ) : (
          <ImageUp className="text-muted-foreground size-5" />
        )}
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <div className="flex gap-2">
          <Button type="button" size="sm" variant="outline" disabled={uploading} onClick={() => inputRef.current?.click()}>
            {uploading ? <Loader2 className="animate-spin" /> : <ImageUp />}
            {value ? "교체" : "업로드"}
          </Button>
          {value ? (
            <Button type="button" size="sm" variant="ghost" onClick={() => onChange(null)}>
              <X />
              제거
            </Button>
          ) : null}
        </div>
        <p className="text-muted-foreground truncate font-mono text-[11px]">{value ?? `최대 ${maxSize}px · WebP 자동 변환`}</p>
      </div>
      <input
        ref={inputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif,image/avif"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0]
          if (file) void handleFile(file)
        }}
      />
    </div>
  )
}
