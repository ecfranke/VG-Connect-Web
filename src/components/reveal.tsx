"use client"

import { usePathname } from "next/navigation"
import { useEffect } from "react"

/**
 * Fades sections in as they scroll into view. Content is fully visible without
 * JavaScript: the hidden starting state only applies once <html> has the
 * "js" class, which this component adds.
 *
 * This lives in the root layout, which stays mounted across client-side
 * navigations (including the browser Back button). So it re-scans on every
 * route change and also watches for sections React inserts later; otherwise
 * a page you come back to keeps its sections hidden.
 */
export function RevealObserver() {
  const pathname = usePathname()

  useEffect(() => {
    document.documentElement.classList.add("js")

    if (!("IntersectionObserver" in window)) {
      document.querySelectorAll<HTMLElement>(".reveal").forEach((el) => el.classList.add("is-visible"))
      return
    }

    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible")
            io.unobserve(entry.target)
          }
        }
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.12 }
    )

    const watched = new WeakSet<Element>()
    const scan = () => {
      document.querySelectorAll<HTMLElement>(".reveal:not(.is-visible)").forEach((el) => {
        if (watched.has(el)) return
        watched.add(el)
        io.observe(el)
      })
    }
    scan()

    // Sections that stream in or are swapped by React after this effect ran
    const mo = new MutationObserver(scan)
    mo.observe(document.body, { childList: true, subtree: true })

    return () => {
      io.disconnect()
      mo.disconnect()
    }
  }, [pathname])

  return null
}
