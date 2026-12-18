import Link from "next/link"
import clsx from "clsx"

import { Dot } from "./dot"

export type FilterOption = { label: string; href: string; active: boolean; dot?: string }

/**
 * A row of pill links (server-rendered, so filters work without JavaScript and
 * every filtered view has its own shareable URL).
 */
export function FilterBar({ label, options }: { label: string; options: FilterOption[] }) {
  return (
    <div className="flex min-w-0 flex-col gap-2.5 sm:flex-row sm:items-center sm:gap-4">
      <p id={`f-${label}`} className="w-24 shrink-0 text-[14px] text-[var(--text-2)]">
        {label}
      </p>
      <ul aria-labelledby={`f-${label}`} className="-mx-[22px] flex min-w-0 gap-2 overflow-x-auto px-[22px] pb-1 sm:mx-0 sm:flex-wrap sm:px-0 [scrollbar-width:none]">
        {options.map((o) => (
          <li key={o.href} className="shrink-0">
            <Link
              href={o.href}
              scroll={false}
              aria-current={o.active ? "true" : undefined}
              className={clsx(
                // Phones: 44px tall (a comfortable tap); wider screens: 36px,
                // a little tighter so the carriers fit on one row
                "inline-flex min-h-11 items-center gap-2 rounded-full px-4 text-[14px] transition-colors sm:min-h-9 sm:px-3.5",
                o.active
                  ? "bg-[var(--text)] text-[var(--bg)]"
                  : "bg-[var(--bg)] text-[var(--text)] shadow-[inset_0_0_0_1px_var(--border)] hover:shadow-[inset_0_0_0_1px_var(--text-2)]"
              )}
            >
              {o.dot && <Dot color={o.dot} />}
              {o.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}
