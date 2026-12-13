"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { useCallback, useEffect, useId, useRef, useState } from "react"
import clsx from "clsx"

import type { Locale } from "@/lib/i18n"

import { Dot } from "./dot"

export type NavLink = { label: string; href: string; dot?: string }
export type NavGroup = { heading: string; links: NavLink[]; large?: boolean }
export type NavItem = { id: string; label: string; href: string; groups?: NavGroup[] }

type Props = {
  locale: Locale
  brand: string
  items: NavItem[]
  phone: string | null
  labels: {
    home: string
    menu: string
    closeMenu: string
    back: string
    showSubmenu: string // contains "{name}"
    switchTo: string
    switchToLabel: string
    call: string
  }
}

const OPEN_DELAY = 120
const CLOSE_DELAY = 180

export function GlobalNav({ locale, brand, items, phone, labels }: Props) {
  const pathname = usePathname()
  const [openId, setOpenId] = useState<string | null>(null) // desktop flyout
  // Keep the last flyout's content mounted while it animates closed
  const [shownId, setShownId] = useState<string | null>(null)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [mobileSub, setMobileSub] = useState<string | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const navRef = useRef<HTMLElement>(null)
  const baseId = useId()

  const otherLocale = locale === "zh" ? "en" : "zh"
  const switchHref = pathname.replace(/^\/(zh|en)(?=\/|$)/, `/${otherLocale}`)

  const clearTimer = () => timer.current && clearTimeout(timer.current)
  const openSoon = (id: string) => {
    clearTimer()
    timer.current = setTimeout(() => setOpenId(id), openId ? 0 : OPEN_DELAY)
  }
  const closeSoon = () => {
    clearTimer()
    timer.current = setTimeout(() => setOpenId(null), CLOSE_DELAY)
  }

  const closeAll = useCallback(() => {
    clearTimer()
    setOpenId(null)
    setMobileOpen(false)
    setMobileSub(null)
  }, [])

  useEffect(() => {
    if (openId) setShownId(openId)
  }, [openId])

  // Close menus on navigation
  useEffect(() => closeAll(), [pathname, closeAll])

  // Escape closes and returns focus to the trigger
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return
      if (openId) {
        const trigger = document.getElementById(`${baseId}-btn-${openId}`)
        setOpenId(null)
        trigger?.focus()
      } else if (mobileOpen) {
        setMobileOpen(false)
        document.getElementById(`${baseId}-burger`)?.focus()
      }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [openId, mobileOpen, baseId])

  // Lock page scroll while the mobile menu is open
  useEffect(() => {
    document.documentElement.style.overflow = mobileOpen ? "hidden" : ""
    return () => {
      document.documentElement.style.overflow = ""
    }
  }, [mobileOpen])

  // Close the mobile menu if the window grows past the breakpoint
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 834px)")
    const onChange = () => mq.matches && setMobileOpen(false)
    mq.addEventListener("change", onChange)
    return () => mq.removeEventListener("change", onChange)
  }, [])

  const isActive = (href: string) => {
    const path = href.split("?")[0]
    return path !== `/${locale}` && (pathname === path || pathname.startsWith(`${path}/`))
  }

  const openItem = items.find((i) => i.id === openId)
  const subItem = items.find((i) => i.id === mobileSub)

  return (
    <>
      {/* Page scrim behind an open flyout (part of the navigation layer) */}
      <div
        aria-hidden
        onClick={closeAll}
        className={clsx(
          "fixed inset-0 z-40 transition-[opacity,backdrop-filter] duration-300",
          "bg-[var(--flyout-scrim)] [backdrop-filter:blur(20px)] [-webkit-backdrop-filter:blur(20px)]",
          "motion-reduce:[backdrop-filter:none] motion-reduce:[-webkit-backdrop-filter:none]",
          openId || mobileOpen ? "opacity-100" : "pointer-events-none opacity-0"
        )}
      />

      <nav
        ref={navRef}
        aria-label={labels.menu}
        onMouseLeave={closeSoon}
        className={clsx(
          "glass relative z-50 text-[var(--nav-text)]",
          mobileOpen && "max-nav:fixed max-nav:inset-0 max-nav:h-dvh max-nav:bg-[var(--nav-solid)] max-nav:[backdrop-filter:none]"
        )}
      >
        {/* ── Bar ─────────────────────────────────────────────────────── */}
        <div className="mx-auto flex h-12 max-w-[1024px] items-center justify-between px-[22px] nav:h-11">
          <Link
            href={`/${locale}`}
            aria-label={`${brand} — ${labels.home}`}
            className="flex h-11 items-center gap-1.5 px-2 -ms-2 text-[var(--text)] opacity-90 hover:opacity-100"
            onMouseEnter={closeSoon}
          >
            <Mark />
            <span className="text-[14px] font-semibold tracking-tight">{brand}</span>
          </Link>

          {/* Desktop links */}
          <ul className="hidden flex-1 items-center justify-evenly px-6 nav:flex">
            {items.map((item) => (
              <li
                key={item.id}
                className="relative flex items-center"
                onMouseEnter={() => (item.groups ? openSoon(item.id) : closeSoon())}
              >
                <Link
                  href={item.href}
                  aria-current={isActive(item.href) ? "page" : undefined}
                  className={clsx(
                    "flex h-11 items-center px-2 text-[12px] leading-none transition-colors duration-200 hover:text-[var(--text)]",
                    (openId === item.id || isActive(item.href)) && "text-[var(--text)]"
                  )}
                >
                  {item.label}
                </Link>
                {item.groups && (
                  <button
                    id={`${baseId}-btn-${item.id}`}
                    type="button"
                    aria-expanded={openId === item.id}
                    aria-controls={`${baseId}-fly-${item.id}`}
                    aria-label={labels.showSubmenu.replace("{name}", item.label)}
                    onClick={() => setOpenId(openId === item.id ? null : item.id)}
                    className="absolute -end-1.5 top-1/2 grid size-5 -translate-y-1/2 place-items-center rounded-full opacity-0 focus-visible:opacity-100"
                  >
                    <Chevron className={clsx("size-2.5 transition-transform", openId === item.id && "rotate-180")} />
                  </button>
                )}
              </li>
            ))}
          </ul>

          <div className="flex items-center gap-1" onMouseEnter={closeSoon}>
            <Link
              href={switchHref}
              hrefLang={otherLocale}
              lang={otherLocale === "zh" ? "zh-CN" : "en"}
              aria-label={labels.switchToLabel}
              onClick={() => {
                document.cookie = `lang=${otherLocale}; path=/; max-age=31536000; samesite=lax`
              }}
              className="grid h-11 min-w-11 place-items-center rounded-full px-2 text-[12px] font-medium hover:text-[var(--text)]"
            >
              {labels.switchTo}
            </Link>
            {phone && (
              <a
                href={phone}
                aria-label={labels.call}
                className="hidden size-11 place-items-center hover:text-[var(--text)] nav:grid"
              >
                <PhoneIcon />
              </a>
            )}
            {/* Mobile menu button: two lines that morph into an X */}
            <button
              id={`${baseId}-burger`}
              type="button"
              aria-expanded={mobileOpen}
              aria-controls={`${baseId}-mobile`}
              aria-label={mobileOpen ? labels.closeMenu : labels.menu}
              onClick={() => {
                setMobileOpen((o) => !o)
                setMobileSub(null)
              }}
              className="grid size-11 place-items-center -me-3 nav:hidden"
            >
              <span aria-hidden className="relative block h-3 w-[18px]">
                <span
                  className={clsx(
                    "absolute inset-x-0 h-[1.5px] rounded bg-current transition-transform duration-300 motion-reduce:transition-none",
                    mobileOpen ? "top-[5px] rotate-45" : "top-0.5"
                  )}
                />
                <span
                  className={clsx(
                    "absolute inset-x-0 h-[1.5px] rounded bg-current transition-transform duration-300 motion-reduce:transition-none",
                    mobileOpen ? "top-[5px] -rotate-45" : "top-[9px]"
                  )}
                />
              </span>
            </button>
          </div>
        </div>

        {/* ── Desktop flyout: the bar's glass grows downward ───────────── */}
        <div
          className={clsx(
            "absolute inset-x-0 top-full hidden overflow-hidden nav:grid",
            "transition-[grid-template-rows] duration-[320ms] ease-[cubic-bezier(0.4,0,0.6,1)] motion-reduce:transition-none",
            openItem ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
          )}
          onMouseEnter={clearTimer}
        >
          <div className="min-h-0">
            <div className="glass border-b border-[var(--hairline)]">
              {items
                .filter((i) => i.groups)
                .map((item) => (
                  <div
                    key={item.id}
                    id={`${baseId}-fly-${item.id}`}
                    hidden={shownId !== item.id}
                    inert={openId !== item.id}
                    className="mx-auto max-w-[1024px] px-[22px] pb-20 pt-10"
                  >
                    <div className="flex gap-x-[88px] gap-y-6">
                      {item.groups!.map((group, gi) => (
                        <div
                          key={group.heading}
                          className="min-w-[150px] [animation:nav-item-in_0.32s_cubic-bezier(0.4,0,0.6,1)_both]"
                          style={{ animationDelay: `${60 + gi * 40}ms` }}
                        >
                          <h2 className="mb-3.5 text-[12px] text-[var(--text-2)]">{group.heading}</h2>
                          <ul className={clsx("grid", group.large ? "gap-3" : "gap-2")}>
                            {group.links.map((link) => (
                              <li key={link.href}>
                                <Link
                                  href={link.href}
                                  onClick={closeAll}
                                  className={clsx(
                                    "inline-flex items-center gap-2 text-[var(--text)] hover:text-[var(--link)]",
                                    group.large
                                      ? "text-[24px] font-semibold leading-[1.17] tracking-display"
                                      : "text-[12px] font-semibold leading-[1.34]"
                                  )}
                                >
                                  {link.dot && <Dot color={link.dot} />}
                                  {link.label}
                                </Link>
                              </li>
                            ))}
                          </ul>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
            </div>
          </div>
        </div>

        {/* ── Mobile full-screen menu ─────────────────────────────────── */}
        <div
          id={`${baseId}-mobile`}
          hidden={!mobileOpen}
          className="h-[calc(100dvh-48px)] overflow-y-auto px-12 pb-16 pt-6 nav:hidden"
        >
          {!subItem ? (
            <ul className="grid gap-1.5">
              {items.map((item, i) => (
                <li
                  key={item.id}
                  className="[animation:nav-item-in_0.4s_cubic-bezier(0.4,0,0.6,1)_both]"
                  style={{ animationDelay: `${40 + i * 30}ms` }}
                >
                  <div className="flex items-center justify-between">
                    <Link
                      href={item.href}
                      onClick={closeAll}
                      aria-current={isActive(item.href) ? "page" : undefined}
                      className="py-1 text-[28px] font-semibold leading-[1.14] text-[var(--text)] tracking-display"
                    >
                      {item.label}
                    </Link>
                    {item.groups && (
                      <button
                        type="button"
                        onClick={() => setMobileSub(item.id)}
                        aria-label={labels.showSubmenu.replace("{name}", item.label)}
                        className="grid size-11 place-items-center -me-3 text-[var(--text-2)]"
                      >
                        <Chevron className="size-3.5 -rotate-90" />
                      </button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <div key={subItem.id}>
              <button
                type="button"
                onClick={() => setMobileSub(null)}
                className="-ms-3 mb-4 flex h-11 items-center gap-1 px-3 text-[var(--text-2)] [animation:nav-item-in_0.3s_both]"
              >
                <Chevron className="size-3.5 rotate-90" />
                <span className="text-[14px]">{labels.back}</span>
              </button>
              <div className="grid gap-9">
                {subItem.groups!.map((group, gi) => (
                  <div
                    key={group.heading}
                    className="[animation:nav-item-in_0.4s_cubic-bezier(0.4,0,0.6,1)_both]"
                    style={{ animationDelay: `${40 + gi * 40}ms` }}
                  >
                    <h2 className="mb-3 text-[17px] text-[var(--text-2)]">{group.heading}</h2>
                    <ul className="grid gap-2.5">
                      {group.links.map((link) => (
                        <li key={link.href}>
                          <Link
                            href={link.href}
                            onClick={closeAll}
                            className={clsx(
                              "inline-flex items-center gap-2.5 text-[var(--text)]",
                              group.large
                                ? "text-[28px] font-semibold leading-[1.14] tracking-display"
                                : "text-[19px] font-semibold"
                            )}
                          >
                            {link.dot && <Dot color={link.dot} />}
                            {link.label}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </nav>
    </>
  )
}

/* ── Small inline icons (no icon library needed) ─────────────────────────── */

function Mark() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden className="shrink-0">
      <rect width="18" height="18" rx="5" fill="currentColor" />
      <path
        d="M4.6 5.2 7.3 12.8h1.2L11.2 5.2M10.6 9.4h3.1v3.4h-1.1"
        stroke="var(--bg)"
        strokeWidth="1.4"
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

function Chevron({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 10 6" className={className} aria-hidden fill="none">
      <path d="M1 1l4 4 4-4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function PhoneIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" aria-hidden fill="none">
      <path
        d="M5.2 3.5h3.3l1.6 4.2-2.2 1.5a11.6 11.6 0 0 0 6.9 6.9l1.5-2.2 4.2 1.6v3.3a1.7 1.7 0 0 1-1.8 1.7A17.2 17.2 0 0 1 3.5 5.3a1.7 1.7 0 0 1 1.7-1.8Z"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
    </svg>
  )
}
