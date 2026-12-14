/**
 * On-demand ISR 캐시 태그 규약 (Phase 2 정의 → Phase 3 공개 페이지에서 `cacheTag`로 부착)
 *
 * - 컬렉션 태그: 해당 테이블 데이터를 읽는 모든 공개 페이지가 부착한다.
 *   (예: 캐릭터 상세는 `character:<slug>` + 표시하는 연관 데이터의 컬렉션 태그 `motives`, `materials`, `gear`)
 * - 엔티티 태그: slug 단위 상세 페이지용. slug가 바뀌면 이전 slug 태그도 함께 무효화한다.
 * - 어드민 저장은 Server Action에서 `updateTag`, 외부 웹훅/크론은 `/api/revalidate`에서 `revalidateTag(tag, { expire: 0 })`.
 */

export const COLLECTION_TAGS = [
  "home",
  "characters",
  "motives",
  "materials",
  "gear",
  "parties",
  "cases",
  "codes",
  "banners",
  "glossary",
] as const

export type CollectionTag = (typeof COLLECTION_TAGS)[number]

export const ENTITY_TAG_PREFIXES = ["character", "party", "case"] as const
export type EntityTagPrefix = (typeof ENTITY_TAG_PREFIXES)[number]

export const characterTag = (slug: string) => `character:${slug}`
export const partyTag = (slug: string) => `party:${slug}`
export const caseTag = (slug: string) => `case:${slug}`

const ENTITY_TAG_RE = /^(character|party|case):[a-z0-9][a-z0-9_-]{0,119}$/

/** `/api/revalidate` 화이트리스트 — 규약 밖의 임의 태그는 거부한다 */
export function isAllowedTag(tag: string): boolean {
  return (COLLECTION_TAGS as readonly string[]).includes(tag) || ENTITY_TAG_RE.test(tag)
}

/** 컬렉션 태그 + (현재/이전) slug 엔티티 태그 묶음. 중복 제거 */
export function entityTags(
  collection: CollectionTag,
  prefix?: EntityTagPrefix,
  ...slugs: (string | null | undefined)[]
): string[] {
  const tags = new Set<string>([collection])
  if (prefix) {
    for (const slug of slugs) if (slug) tags.add(`${prefix}:${slug}`)
  }
  return [...tags]
}
