import { NextResponse } from "next/server"

import type { NextRequest } from "next/server"

import { defaultLocale, isLocale } from "@/lib/i18n"

const SAFE_HOST = /^[A-Za-z0-9.-]+(:\d{1,5})?$|^\[[0-9A-Fa-f:.]+\](:\d{1,5})?$/
const LOOPBACK = /^(localhost|127(\.\d+){3}|\[::1\])(:\d+)?$/i

/**
 * The address the browser actually used. Behind a reverse proxy (宝塔 Nginx)
 * or on the LAN, request.nextUrl points at this server's own listen address
 * (e.g. http://localhost:3000), which visitors can't open.
 */
function publicOrigin(request: NextRequest) {
  const h = request.headers
  const first = (v: string | null) => v?.split(",")[0]?.trim() || ""
  let host = first(h.get("x-forwarded-host")) || first(h.get("host"))
  let proto = first(h.get("x-forwarded-proto")) || request.nextUrl.protocol.replace(/:$/, "")
  if (!SAFE_HOST.test(host)) host = request.nextUrl.host
  if (proto !== "https") proto = "http"
  // 宝塔 may forward Host: localhost — fall back to the configured public address
  if (LOOPBACK.test(host) && process.env.SITE_URL) {
    try {
      return new URL(process.env.SITE_URL).origin
    } catch {
      /* invalid SITE_URL: keep the header value */
    }
  }
  return `${proto}://${host}`
}

// Send "/" and any unprefixed path to /zh/... or /en/...
export function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl
  const first = pathname.split("/")[1] ?? ""
  if (isLocale(first)) return NextResponse.next()

  const cookie = request.cookies.get("lang")?.value
  const accept = request.headers.get("accept-language") ?? ""
  const locale =
    cookie && isLocale(cookie)
      ? cookie
      : /^\s*zh|,\s*zh/i.test(accept)
        ? "zh"
        : defaultLocale

  const target = `/${locale}${pathname === "/" ? "" : pathname}${search}`
  return NextResponse.redirect(new URL(target, publicOrigin(request)))
}

export const config = {
  matcher: [
    "/((?!api|_next/static|_next/image|favicon.ico|icon.svg|robots.txt|sitemap.xml).*)",
  ],
}
