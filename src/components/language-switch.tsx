"use client"

import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import clsx from "clsx"

import type { Locale } from "@/lib/i18n"

/**
 * A link to the same page in the other language. Keeps the query string
 * and #hash too, so a chosen plan or a carrier filter survives the switch,
 * and remembers the choice in the `lang` cookie.
 */
export function LocaleLink({
  to,
  className,
  children,
  ...rest
}: {
  to: Locale
  className?: string
  children: React.ReactNode
} & Omit<React.ComponentProps<typeof Link>, "href" | "onClick">) {
  const pathname = usePathname()
  const router = useRouter()
  const href = pathname.replace(/^\/(zh|en)(?=\/|$)/, `/${to}`)
  return (
    <Link
      href={href}
      hrefLang={to}
      lang={to === "zh" ? "zh-CN" : "en"}
      className={className}
      onClick={(e) => {
        document.cookie = `lang=${to}; path=/; max-age=31536000; samesite=lax`
        const extra = window.location.search + window.location.hash
        if (extra && !e.metaKey && !e.ctrlKey && !e.shiftKey) {
          e.preventDefault()
          router.push(href + extra)
        }
      }}
      {...rest}
    >
      {children}
    </Link>
  )
}

/** Phones: 44pt tall tap targets */
const TALL = "max-sm:inline-flex max-sm:min-h-11 max-sm:items-center max-sm:text-[14px]"

/** Footer, Apple-style: "Canada · 中文 | English", the current language in bold */
export function FooterLanguages({ locale, region, label }: { locale: Locale; region: string; label: string }) {
  const langs: { id: Locale; name: string }[] = [
    { id: "zh", name: "中文" },
    { id: "en", name: "English" },
  ]
  return (
    <nav aria-label={label} className="flex items-center gap-2">
      <span>{region}</span>
      <span aria-hidden>·</span>
      {langs.map((l, i) => (
        <span key={l.id} className="flex items-center gap-2">
          {i > 0 && (
            <span aria-hidden className="text-[var(--border)]">
              |
            </span>
          )}
          {l.id === locale ? (
            <span lang={l.id === "zh" ? "zh-CN" : "en"} aria-current="true" className={clsx("font-semibold text-[var(--text)]", TALL)}>
              {l.name}
            </span>
          ) : (
            <LocaleLink to={l.id} className={clsx("text-[var(--link)] hover:underline", TALL)}>
              {l.name}
            </LocaleLink>
          )}
        </span>
      ))}
    </nav>
  )
}
