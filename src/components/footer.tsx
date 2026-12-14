import Link from "next/link"

import type { Catalog } from "@/lib/catalog"
import type { Dictionary } from "@/lib/dictionary"
import type { Locale } from "@/lib/i18n"

import { telHref } from "@/lib/format"
import { pick } from "@/lib/i18n"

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
  ]

  return (
    <footer className="bg-[var(--bg-alt)] text-[12px] leading-[1.34] text-[var(--text-2)]">
      <div className="mx-auto max-w-[980px] px-[22px] pb-5 pt-4">
        <div className="border-b border-[var(--border)] pb-4 pt-2">
          {/* The owner's own footer text often already states the currency/tax
              rule — don't print that sentence twice. */}
          <p>
            {disclaimer && /加元|加币|CAD|Canadian dollar/i.test(disclaimer)
              ? d.plans.disclaimerOffers
              : `${d.plans.disclaimerPrices} ${d.plans.disclaimerOffers}`}
          </p>
          {disclaimer && <p className="mt-2.5">{disclaimer}</p>}
        </div>

        <nav aria-label={d.footer.shop} className="grid grid-cols-2 gap-x-5 gap-y-6 py-5 sm:grid-cols-3">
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
          <p className="border-t border-[var(--border)] pt-4">
            {s.phone && (
              <a href={telHref(s.phone)} className="text-[var(--link)] hover:underline">
                {s.phone}
              </a>
            )}
            {s.phone && s.email && <span className="mx-2">·</span>}
            {s.email && (
              <a href={`mailto:${s.email}`} className="text-[var(--link)] hover:underline">
                {s.email}
              </a>
            )}
          </p>
        )}

        <div className="mt-4 flex flex-col gap-2 border-t border-[var(--border)] pt-4 sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {new Date().getFullYear()} {brand}. {d.footer.rights} {d.footer.parent}
          </p>
          <p className="flex gap-2">
            <span>{d.footer.region}</span>
            <span aria-hidden>·</span>
            <Link
              href={locale === "zh" ? "/en" : "/zh"}
              hrefLang={locale === "zh" ? "en" : "zh"}
              lang={locale === "zh" ? "en" : "zh"}
              className="text-[var(--link)] hover:underline"
            >
              {d.footer.switchTo}
            </Link>
          </p>
        </div>
      </div>
    </footer>
  )
}
