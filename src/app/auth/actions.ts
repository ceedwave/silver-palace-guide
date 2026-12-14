"use server"

import { headers } from "next/headers"
import { redirect } from "next/navigation"

import { getSiteUrl, isSupabaseConfigured, safeNextPath } from "@/lib/env"
import { createClient } from "@/lib/supabase/server"

const NATIVE_PROVIDERS = ["google", "discord"] as const
type NativeProvider = (typeof NATIVE_PROVIDERS)[number]

function isNativeProvider(value: unknown): value is NativeProvider {
  return typeof value === "string" && (NATIVE_PROVIDERS as readonly string[]).includes(value)
}

async function getOrigin() {
  const siteUrl = getSiteUrl()
  if (siteUrl) return siteUrl
  const h = await headers()
  const host = h.get("x-forwarded-host") ?? h.get("host")
  const proto = h.get("x-forwarded-proto") ?? "http"
  return `${proto}://${host}`
}

/** Google / Discord — Supabase Auth 네이티브 OAuth (PKCE) */
export async function signInWithProvider(formData: FormData) {
  const provider = formData.get("provider")
  const next = safeNextPath(formData.get("next"))

  if (!isNativeProvider(provider)) redirect("/login?error=provider")
  if (!isSupabaseConfigured()) redirect("/login?error=config")

  const supabase = await createClient()
  const origin = await getOrigin()
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider,
    options: {
      redirectTo: `${origin}/api/auth/callback?next=${encodeURIComponent(next)}`,
    },
  })

  if (error || !data.url) redirect("/login?error=oauth")
  redirect(data.url)
}

export async function signOut() {
  if (isSupabaseConfigured()) {
    const supabase = await createClient()
    await supabase.auth.signOut()
  }
  redirect("/")
}
