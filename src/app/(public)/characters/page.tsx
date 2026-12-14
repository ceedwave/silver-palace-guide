import type { Metadata } from "next"

import { CharacterBrowser } from "@/components/character/character-browser"
import { PageHeader } from "@/components/layout/page-header"
import { getCharacters } from "@/lib/data/queries"

export const metadata: Metadata = {
  title: "캐릭터 도감",
  description: "7대 리액터 속성 · 4대 역할군 · 6대 신분 · 희귀도 필터와 별칭 통합 검색으로 캐릭터를 찾아보세요.",
}

export default async function CharactersPage() {
  const characters = await getCharacters()
  return (
    <>
      <PageHeader title="캐릭터 도감" description="7개 리액터 속성 · 4대 역할군 · 6대 신분 · 별칭 통합 검색" />
      <CharacterBrowser characters={characters} />
    </>
  )
}
