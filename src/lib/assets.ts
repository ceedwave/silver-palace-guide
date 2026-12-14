/**
 * 에셋 경로 추상화 — DB에는 `assets` 버킷 상대 경로(예: `characters/cinderella-1734000000.webp`)를 저장하고,
 * 화면에서는 `NEXT_PUBLIC_ASSET_BASE_URL`로 해석한다. (Supabase Storage → Cloudflare R2 전환 시 env만 교체)
 */

export const ASSET_BUCKET = "assets"

export function assetUrl(pathOrUrl: string | null | undefined): string | null {
  if (!pathOrUrl) return null
  if (/^https?:\/\//i.test(pathOrUrl)) return pathOrUrl
  const base = process.env.NEXT_PUBLIC_ASSET_BASE_URL?.replace(/\/+$/, "")
  if (!base) return null
  return `${base}/${pathOrUrl.replace(/^\/+/, "")}`
}

/** 업로드 파일명용 slug — ASCII `[a-z0-9_-]`만 허용 (한글·공백·경로 문자 제거) */
export function toAssetSlug(value: string | null | undefined, fallback = "asset"): string {
  const slug = (value ?? "")
    .normalize("NFKD")
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, "-")
    .replace(/-{2,}/g, "-")
    .replace(/^[-_]+|[-_]+$/g, "")
    .slice(0, 60)
  return slug || fallback
}

export const ASSET_FOLDERS = [
  "characters",
  "motives",
  "materials",
  "gear",
  "catalysts",
  "cases",
  "clues",
  "banners",
] as const
export type AssetFolder = (typeof ASSET_FOLDERS)[number]
