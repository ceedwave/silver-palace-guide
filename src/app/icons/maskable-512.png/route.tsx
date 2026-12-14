import { renderAppIcon } from "@/lib/pwa/app-icon"

export function GET() {
  return renderAppIcon(512, { maskable: true })
}
