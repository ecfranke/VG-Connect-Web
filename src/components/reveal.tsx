"use client"

import { useEffect } from "react"

/**
 * Fades sections in as they scroll into view. Content is fully visible without
 * JavaScript: the hidden starting state only applies once <html> has the
 * "js" class, which this component adds.
 */
export function RevealObserver() {
  useEffect(() => {
    document.documentElement.classList.add("js")
    const els = Array.from(document.querySelectorAll<HTMLElement>(".reveal:not(.is-visible)"))
    if (!("IntersectionObserver" in window)) {
      els.forEach((el) => el.classList.add("is-visible"))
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
    els.forEach((el) => io.observe(el))
    return () => io.disconnect()
  })
  return null
}
