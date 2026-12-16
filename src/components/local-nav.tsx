import Link from "next/link"
import clsx from "clsx"

/**
 * Apple-style sticky product bar that sits under the global nav and stays
 * pinned while scrolling. Frosted glass because it floats over content.
 */
export function LocalNav({
  title,
  titleHref,
  links,
  cta,
}: {
  title: string
  titleHref: string
  links: { label: string; href: string; active?: boolean }[]
  cta: { label: string; href: string }
}) {
  return (
    <div className="glass sticky top-0 z-30 border-b border-[var(--hairline)]">
      <div className="mx-auto flex h-[52px] max-w-[1024px] items-center justify-between gap-4 px-[22px]">
        <Link href={titleHref} className="type-eyebrow flex h-11 shrink-0 items-center !text-[19px] md:!text-[21px]">
          {title}
        </Link>
        <div className="flex min-w-0 items-center gap-5">
          {links.length > 0 && <ul className="hidden items-center gap-5 md:flex">
            {links.map((l) => (
              <li key={l.href}>
                <Link
                  href={l.href}
                  aria-current={l.active ? "page" : undefined}
                  className={clsx(
                    "text-[12px] transition-colors",
                    l.active ? "text-[var(--text)]" : "text-[var(--text)] opacity-80 hover:opacity-100"
                  )}
                >
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>}
          <Link
            href={cta.href}
            className="btn btn-primary btn-sm relative !min-h-7 !px-[11px] !py-1 !text-[12px] before:absolute before:-inset-x-1 before:-inset-y-2 before:content-['']"
          >
            {cta.label}
          </Link>
        </div>
      </div>
    </div>
  )
}
