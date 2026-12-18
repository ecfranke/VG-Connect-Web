import Link from "next/link"

import type { Catalog } from "@/lib/catalog"
import type { Dictionary } from "@/lib/dictionary"
import type { Locale } from "@/lib/i18n"

import { telHref } from "@/lib/format"
import { pick } from "@/lib/i18n"

import { FooterLanguages } from "./language-switch"

/** Apple-style footer: small grey type, a short legal paragraph, then link columns. */
export function Footer({
  locale,
  d,
  catalog,
}: {
  locale: Locale
  d: Dictionary
  catalog: Catalog
}) {
  const s = catalog.settings
  const brand = pick(s.storeNameEn, s.storeNameZh, locale)
  const disclaimer = pick(s.disclaimerEn, s.disclaimerZh, locale)
  const base = `/${locale}`

  const columns = [
    {
      title: d.footer.shop,
      links: [
        { label: d.nav.mobile, href: `${base}/mobile` },
        { label: d.nav.internet, href: `${base}/internet` },
        { label: d.nav.deals, href: `${base}/deals` },
      ],
    },
    {
      title: d.footer.help,
      links: [
        { label: d.form.pageTitle, href: `${base}/get-started` },
        { label: d.nav.support, href: `${base}/contact` },
        { label: d.nav.stores, href: `${base}/stores` },
      ],
    },
    {
      title: d.footer.authorized,
      links: catalog.carriers.map((c) => ({
        label: pick(c.name, c.nameZh, locale),
        href: `${base}/mobile?carrier=${c.slug}`,
      })),
    },
    // A column with nothing in it (e.g. the catalog can't load) isn't shown
  ].filter((col) => col.links.length > 0)

  return (
    <footer className="bg-[var(--bg-alt)] text-[12px] leading-[1.34] text-[var(--text-2)]">
      <div className="mx-auto max-w-[980px] px-[22px] pb-5 pt-4">
        {/* Fine print: a readable measure (~70 characters) and looser leading */}
        <div className="border-b border-[var(--border)] pb-4 pt-2 [&>p]:max-w-[72ch] [&>p]:leading-[1.5]">
          {/* The owner's own footer text often already states the currency/tax
              rule — don't print that sentence twice. */}
          <p>
            {disclaimer && /加元|加币|CAD|Canadian dollar/i.test(disclaimer)
              ? d.plans.disclaimerOffers
              : `${d.plans.disclaimerPrices} ${d.plans.disclaimerOffers}`}
          </p>
          {disclaimer && <p className="mt-2.5">{disclaimer}</p>}
        </div>

        {/* Phones: Apple-style accordion — each column is one 44pt row that
            opens to its links, so nothing is a tiny tap target and the footer
            stays short. Larger screens show the columns. */}
        <nav aria-label={d.footer.shop} className="py-2 sm:hidden">
          {columns.map((col) => (
            <details key={col.title} className="group border-b border-[var(--border)] last:border-b-0">
              <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between text-[14px] font-semibold text-[var(--text)] [&::-webkit-details-marker]:hidden">
                {col.title}
                <svg viewBox="0 0 12 12" className="size-3 text-[var(--text-2)] transition-transform group-open:rotate-45" aria-hidden>
                  <path d="M6 1.5v9M1.5 6h9" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
                </svg>
              </summary>
              <ul className="pb-2">
                {col.links.map((l) => (
                  <li key={l.href}>
                    <Link href={l.href} className="flex min-h-11 items-center ps-3 text-[14px] text-[var(--text)]">
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </details>
          ))}
        </nav>
        <nav aria-label={d.footer.shop} className="grid grid-cols-3 gap-x-5 gap-y-6 py-5 max-sm:hidden">
          {columns.map((col) => (
            <div key={col.title}>
              <h2 className="mb-2 font-semibold text-[var(--text)]">{col.title}</h2>
              <ul className="grid gap-2">
                {col.links.map((l) => (
                  <li key={l.href}>
                    <Link href={l.href} className="hover:text-[var(--text)] hover:underline">
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>

        {(s.phone || s.email) && (
          <p className="border-t border-[var(--border)] pt-4 max-sm:pt-1">
            {s.phone && (
              <a href={telHref(s.phone)} className="max-sm:inline-flex max-sm:min-h-11 max-sm:items-center max-sm:text-[14px] text-[var(--link)] hover:underline">
                {s.phone}
              </a>
            )}
            {s.phone && s.email && <span className="mx-2">·</span>}
            {s.email && (
              <a href={`mailto:${s.email}`} className="max-sm:inline-flex max-sm:min-h-11 max-sm:items-center max-sm:text-[14px] text-[var(--link)] hover:underline">
                {s.email}
              </a>
            )}
          </p>
        )}

        <div className="mt-4 flex flex-col gap-2 border-t border-[var(--border)] pt-4 sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {new Date().getFullYear()} {brand}. {d.footer.rights} {d.footer.parent}
          </p>
          <FooterLanguages locale={locale} region={d.footer.region} label={d.footer.language} />
        </div>
      </div>
    </footer>
  )
}
