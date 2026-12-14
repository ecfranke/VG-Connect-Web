"use client"

import { useEffect, useRef, useState } from "react"
import clsx from "clsx"

import type { ReactNode } from "react"

/**
 * Horizontal card gallery with scroll-snap and Apple-style round paddles.
 * Swipe/trackpad scroll works without the paddles; paddles hide at the ends.
 */
export function Gallery({
  children,
  label,
  previous,
  next,
  tone = "light",
}: {
  children: ReactNode
  label: string
  previous: string
  next: string
  tone?: "light" | "dark"
}) {
  const ref = useRef<HTMLUListElement>(null)
  const [atStart, setAtStart] = useState(true)
  const [atEnd, setAtEnd] = useState(false)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const update = () => {
      setAtStart(el.scrollLeft <= 4)
      setAtEnd(el.scrollLeft + el.clientWidth >= el.scrollWidth - 4)
    }
    update()
    el.addEventListener("scroll", update, { passive: true })
    window.addEventListener("resize", update)
    return () => {
      el.removeEventListener("scroll", update)
      window.removeEventListener("resize", update)
    }
  }, [])

  const scrollBy = (dir: 1 | -1) => {
    const el = ref.current
    if (!el) return
    const card = el.querySelector("li")
    const step = card ? card.getBoundingClientRect().width + 20 : el.clientWidth * 0.8
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    el.scrollBy({ left: dir * step, behavior: reduce ? "auto" : "smooth" })
  }

  const paddle = clsx(
    "grid size-11 place-items-center rounded-full transition-opacity disabled:cursor-default disabled:opacity-40",
    tone === "dark"
      ? "bg-[#333336] text-[#f5f5f7] hover:bg-[#424245]"
      : "bg-[#e8e8ed] text-[#1d1d1f] hover:bg-[#dcdce1] dark:bg-[#333336] dark:text-[#f5f5f7]"
  )

  return (
    <div>
      <ul ref={ref} aria-label={label} className="gallery">
        {children}
      </ul>
      {/* Phones swipe the row; the paddles are for mouse users (44px targets) */}
      <div className="mx-auto hidden max-w-[980px] justify-end gap-3.5 px-[22px] md:flex">
        <button type="button" className={paddle} onClick={() => scrollBy(-1)} disabled={atStart} aria-label={previous}>
          <svg viewBox="0 0 36 36" className="size-11" aria-hidden>
            <path d="M21 12 15 18l6 6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
        <button type="button" className={paddle} onClick={() => scrollBy(1)} disabled={atEnd} aria-label={next}>
          <svg viewBox="0 0 36 36" className="size-11" aria-hidden>
            <path d="m15 12 6 6-6 6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      </div>
    </div>
  )
}
