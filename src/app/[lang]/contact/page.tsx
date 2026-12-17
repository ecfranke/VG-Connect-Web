import type { Locale } from "@/lib/i18n"
import type { Metadata } from "next"

import { getCatalog } from "@/lib/catalog"
import { getDictionary } from "@/lib/dictionary"
import { telHref, hourLines } from "@/lib/format"
import { pick } from "@/lib/i18n"
import { issueFormToken } from "@/lib/security"

import { InquiryForm } from "@/components/inquiry-form"

// The form carries a fresh anti-bot timestamp, so this page is never cached
export const dynamic = "force-dynamic"

export async function generateMetadata(props: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const d = getDictionary((await props.params).lang as Locale)
  return { title: d.contact.title, description: d.contact.intro }
}

export default async function ContactPage(props: { params: Promise<{ lang: string }> }) {
  const locale = (await props.params).lang as Locale
  const d = getDictionary(locale)
  const { settings, stores } = await getCatalog()

  return (
    <section className="bg-[var(--bg-alt)] pb-24">
      <div className="mx-auto max-w-[980px] px-[22px] pt-12 md:pt-16">
        <h1 className="type-headline tracking-display">{d.contact.headline}</h1>
        <p className="type-intro mt-3 max-w-[46ch] text-[var(--text-2)]">{d.contact.intro}</p>

        <div className="mt-10 grid items-start gap-8 md:grid-cols-[minmax(0,1fr)_320px] md:gap-10">
          <InquiryForm locale={locale} d={{ form: d.form }} token={issueFormToken()} type="GENERAL" />

          <aside className="grid gap-5 rounded-[18px] bg-[var(--tile)] p-7 md:sticky md:top-6">
            {settings.phone && (
              <div>
                <h2 className="text-[14px] font-semibold text-[var(--text-2)]">{d.stores.call}</h2>
                <a href={telHref(settings.phone)} className="type-title mt-1 flex min-h-11 items-center text-[var(--link)] hover:underline">
                  {settings.phone}
                </a>
              </div>
            )}
            {settings.email && (
              <div>
                <h2 className="text-[14px] font-semibold text-[var(--text-2)]">{d.form.email}</h2>
                <a href={`mailto:${settings.email}`} className="mt-1 flex min-h-11 items-center break-all text-[17px] text-[var(--link)] hover:underline">
                  {settings.email}
                </a>
              </div>
            )}
            {stores.map((s) => (
              <div key={s.id} className="border-t border-[var(--hairline)] pt-5">
                <h2 className="text-[17px] font-semibold">{pick(s.nameEn, s.nameZh, locale)}</h2>
                <p className="mt-1 text-[14px] text-[var(--text-2)]">
                  {s.address}, {s.city} {s.province}
                </p>
                {s.hoursEn && (
                  <ul className="mt-1 text-[14px] tabular-nums text-[var(--text-2)]">
                    {hourLines(pick(s.hoursEn, s.hoursZh, locale)).map((h) => (
                      <li key={h}>{h}</li>
                    ))}
                  </ul>
                )}
              </div>
            ))}
          </aside>
        </div>
      </div>
    </section>
  )
}
