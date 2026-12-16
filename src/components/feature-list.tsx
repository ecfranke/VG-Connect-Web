"use client"

import { useId, useState } from "react"
import clsx from "clsx"

export function Feature({ text, className }: { text: string; className?: string }) {
  return (
    <li className={clsx("flex gap-2.5", className)}>
      <svg viewBox="0 0 16 16" className="mt-[3px] size-3.5 shrink-0 text-[var(--success)]" aria-hidden>
        <path d="M3 8.5 6.4 12 13 4.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <span>{text}</span>
    </li>
  )
}

function Chevron({ open }: { open: boolean }) {
  return (
    <svg viewBox="0 0 12 12" className={clsx("size-3 transition-transform", open && "rotate-180")} aria-hidden>
      <path d="m2.5 4.5 3.5 3.5 3.5-3.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

/**
 * Selling points, listed once. From md up every point shows. On phones a
 * button folds them: all of them ("3 features", list pages) or all but the
 * first ("2 more").
 */
export function FeatureList({
  items,
  label,
  foldAll,
}: {
  items: string[]
  /** Button text on phones */
  label: string
  foldAll?: boolean
}) {
  const [open, setOpen] = useState(false)
  const id = useId()
  const folded = (i: number) => !open && (foldAll || i > 0)
  const button =
    (foldAll || items.length > 1) && (
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((o) => !o)}
        className={clsx(
          "flex min-h-11 cursor-pointer items-center gap-1 text-[var(--link)] md:hidden",
          !foldAll && "mt-2"
        )}
      >
        {label}
        <Chevron open={open} />
      </button>
    )
  return (
    <div className={clsx("border-t border-[var(--hairline)] text-[14px] leading-[1.43]", foldAll ? "md:pt-5" : "pt-5")}>
      {foldAll && button}
      <ul id={id} className={clsx("grid gap-2", foldAll && open && "max-md:pb-2")}>
        {items.map((f, i) => (
          <Feature key={f} text={f} className={folded(i) ? "max-md:hidden" : undefined} />
        ))}
      </ul>
      {!foldAll && button}
    </div>
  )
}
