import Link from "next/link"
import clsx from "clsx"

import type { Locale } from "@/lib/i18n"
import type { Metadata } from "next"

import { getCatalog } from "@/lib/catalog"
import { getDictionary } from "@/lib/dictionary"
import { telHref, hourLines } from "@/lib/format"
import { pick } from "@/lib/i18n"

export async function generateMetadata(props: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const d = getDictionary((await props.params).lang as Locale)
  return { title: d.stores.title, description: d.stores.intro }
}

export default async function StoresPage(props: { params: Promise<{ lang: string }> }) {
  const locale = (await props.params).lang as Locale
  const d = getDictionary(locale)
  const { stores, ok } = await getCatalog()

  return (
    <section className="bg-[var(--bg-alt)] pb-16 md:pb-24">
      <div className="mx-auto max-w-[980px] px-[22px] pt-14 md:pt-20">
        <h1 className="type-hero tracking-display">{d.stores.headline}</h1>
        <p className="type-intro mt-4 max-w-[40ch] text-[var(--text-2)]">{d.stores.intro}</p>

        {stores.length === 0 ? (
          <p role="status" className="mt-12 text-[17px]">
            {ok ? d.stores.none : d.plans.unavailable}
          </p>
        ) : (
          <ul className={clsx("mt-12 grid gap-5", stores.length > 1 && "md:grid-cols-2")}>
            {stores.map((s) => {
              const name = pick(s.nameEn, s.nameZh, locale)
              const hours = pick(s.hoursEn, s.hoursZh, locale)
              // No map link saved: search the address in Google Maps
              const map =
                s.mapUrl ||
                `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                  [s.address, s.city, s.province, s.postalCode].filter(Boolean).join(", ")
                )}`
              const wide = stores.length === 1
              return (
                <li key={s.id} id={s.id} className="reveal scroll-mt-24">
                  <article
                    aria-labelledby={`s-${s.id}`}
                    className={clsx(
                      "grid h-full gap-8 rounded-[18px] bg-[var(--tile)] p-8 md:p-10",
                      wide && "md:grid-cols-[minmax(0,1fr)_auto] md:items-end"
                    )}
                  >
                    <div>
                      <h2 id={`s-${s.id}`} className="type-title">
                        {name}
                      </h2>
                      <div className={clsx("mt-6 grid gap-6", wide && "sm:grid-cols-2")}>
                        <div>
                          <h3 className="text-[14px] font-semibold text-[var(--text-2)]">{d.stores.address}</h3>
                          <address className="mt-1 text-[17px] not-italic">
                            {s.address}
                            <br />
                            {s.city} {s.province} {s.postalCode}
                          </address>
                        </div>
                        {hours && (
                          <div>
                            <h3 className="text-[14px] font-semibold text-[var(--text-2)]">{d.stores.hours}</h3>
                            <ul className="mt-1 text-[17px] tabular-nums">
                              {hourLines(hours).map((h) => (
                                <li key={h}>{h}</li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </div>
                    </div>
                    {/* Everything you can do about this store, in the card */}
                    <div className={clsx("flex flex-col gap-3", wide ? "sm:flex-row md:flex-col" : "sm:flex-row sm:flex-wrap")}>
                      <Link href={`/${locale}/get-started`} className="btn btn-primary">
                        {d.stores.callback}
                      </Link>
                      {s.phone && (
                        <a href={telHref(s.phone)} className="btn btn-secondary tabular-nums">
                          {d.stores.call} {s.phone}
                        </a>
                      )}
                      <a href={map} target="_blank" rel="noopener noreferrer" className="btn btn-secondary">
                        {d.stores.directions}
                      </a>
                    </div>
                  </article>
                </li>
              )
            })}
          </ul>
        )}
      </div>
    </section>
  )
}
