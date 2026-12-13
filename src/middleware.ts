import { NextResponse } from "next/server"

import type { NextRequest } from "next/server"

import { defaultLocale, isLocale } from "@/lib/i18n"

// Send "/" and any unprefixed path to /zh/... or /en/...
export function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl
  const first = pathname.split("/")[1] ?? ""
  if (isLocale(first)) return NextResponse.next()

  const cookie = request.cookies.get("lang")?.value
  const accept = request.headers.get("accept-language") ?? ""
  const locale =
    cookie && isLocale(cookie) ? cookie : /^\s*zh|,\s*zh/i.test(accept) ? "zh" : defaultLocale

  const url = request.nextUrl.clone()
  url.pathname = `/${locale}${pathname === "/" ? "" : pathname}`
  url.search = search
  return NextResponse.redirect(url)
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|icon.svg|robots.txt|sitemap.xml).*)"],
}
