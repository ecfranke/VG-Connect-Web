import Link from "next/link"

import type { Locale } from "@/lib/i18n"
import type { Metadata } from "next"

import { getCatalog } from "@/lib/catalog"
import { getDictionary } from "@/lib/dictionary"
import { telHref } from "@/lib/format"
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
    <section className="bg-[var(--bg-alt)] pb-24">
      <div className="mx-auto max-w-[980px] px-[22px] pt-14 md:pt-20">
        <h1 className="type-hero tracking-display">{d.stores.headline}</h1>
        <p className="type-intro mt-4 max-w-[40ch] text-[var(--text-2)]">{d.stores.intro}</p>

        {stores.length === 0 ? (
          <p role="status" className="mt-12 text-[17px]">
            {ok ? d.stores.none : d.plans.unavailable}
          </p>
        ) : (
          <ul className="mt-12 grid gap-5 md:grid-cols-2">
            {stores.map((s) => {
              const name = pick(s.nameEn, s.nameZh, locale)
              const hours = pick(s.hoursEn, s.hoursZh, locale)
              return (
                <li key={s.id} id={s.id} className="reveal scroll-mt-24">
                  <article aria-labelledby={`s-${s.id}`} className="flex h-full flex-col rounded-[18px] bg-[var(--tile)] p-8">
                    <h2 id={`s-${s.id}`} className="type-title">
                      {name}
                    </h2>
                    <address className="mt-3 text-[17px] not-italic">
                      {s.address}
                      <br />
                      {s.city} {s.province} {s.postalCode}
                    </address>
                    {hours && (
                      <div className="mt-5">
                        <h3 className="text-[14px] font-semibold">{d.stores.hours}</h3>
                        <p className="mt-1 whitespace-pre-line text-[17px] text-[var(--text-2)]">{hours}</p>
                      </div>
                    )}
                    <div className="mt-auto flex flex-wrap gap-x-6 gap-y-3 pt-7">
                      {s.phone && (
                        <a href={telHref(s.phone)} className="link-arrow text-[17px]">
                          {d.stores.call} {s.phone}
                        </a>
                      )}
                      {s.mapUrl && (
                        <a href={s.mapUrl} target="_blank" rel="noopener noreferrer" className="link-arrow text-[17px]">
                          {d.stores.directions}
                        </a>
                      )}
                    </div>
                  </article>
                </li>
              )
            })}
          </ul>
        )}

        <div className="mt-12 text-center">
          <Link href={`/${locale}/get-started`} className="btn btn-primary">
            {d.form.submit}
          </Link>
        </div>
      </div>
    </section>
  )
}
