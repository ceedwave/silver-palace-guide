"use client"

import { createContext, useContext, useMemo } from "react"

export type GlossaryEntry = { term_ko: string; term_en: string | null; short_desc: string }

type Matcher = { re: RegExp | null; map: Map<string, GlossaryEntry> }

const GlossaryContext = createContext<Matcher>({ re: null, map: new Map() })

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")

export function GlossaryProvider({ terms, children }: { terms: GlossaryEntry[]; children: React.ReactNode }) {
  const matcher = useMemo<Matcher>(() => {
    const map = new Map<string, GlossaryEntry>()
    for (const t of terms) {
      map.set(t.term_ko, t)
      // 영문 용어는 단어 경계 오탐을 피하려고 4자 이상만 매칭
      if (t.term_en && t.term_en.length >= 4) map.set(t.term_en.toLowerCase(), t)
    }
    // "패링 / 회피 / 저지"처럼 슬래시로 묶인 용어는 개별 단어로도 매칭
    for (const t of terms) {
      if (t.term_ko.includes("/")) {
        for (const part of t.term_ko.split("/").map((p) => p.trim()).filter((p) => p.length >= 2)) {
          if (!map.has(part)) map.set(part, t)
        }
      }
    }
    const keys = [...map.keys()].sort((a, b) => b.length - a.length)
    return { map, re: keys.length ? new RegExp(`(${keys.map(escapeRe).join("|")})`, "gi") : null }
  }, [terms])

  return <GlossaryContext.Provider value={matcher}>{children}</GlossaryContext.Provider>
}

export const useGlossary = () => useContext(GlossaryContext)
