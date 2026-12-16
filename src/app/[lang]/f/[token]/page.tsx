import Link from "next/link"

import type { Locale } from "@/lib/i18n"
import type { Metadata } from "next"

import { carrierMap, getCatalog } from "@/lib/catalog"
import { getCustomerLink } from "@/lib/customer-link"
import { getDictionary } from "@/lib/dictionary"
import { telHref } from "@/lib/format"
import { issueFormToken } from "@/lib/security"

import { InquiryForm } from "@/components/inquiry-form"
import { SelectionSummary } from "@/components/selection-summary"

// Never cached, never indexed, never sends the token on as a referrer
export const dynamic = "force-dynamic"
export async function generateMetadata(props: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const d = getDictionary((await props.params).lang as Locale)
  return { title: d.link.pageTitle, robots: { index: false, follow: false }, referrer: "no-referrer" }
}

/** A link a staff member sent: confirm the order, fill in details, accept the terms */
export default async function CustomerLinkPage(props: { params: Promise<{ lang: string; token: string }> }) {
  const { lang, token } = await props.params
  const locale = lang as Locale
  const d = getDictionary(locale)
  const [link, catalog] = await Promise.all([getCustomerLink(token, locale), getCatalog()])

  const mobile = link !== "gone" && link !== "error" && link.type === "MOBILE" ? catalog.mobilePlans.find((p) => p.id === link.planId) : undefined
  const internet =
    link !== "gone" && link !== "error" && link.type === "INTERNET" ? catalog.internetPlans.find((p) => p.id === link.planId) : undefined
  const plan = mobile ?? internet

  if (link === "gone" || link === "error" || !plan) {
    const phone = catalog.settings?.phone
    const gone = link !== "error"
    return (
      <section className="bg-[var(--bg-alt)] pb-24">
        <div className="mx-auto max-w-[680px] px-[22px] pt-16 text-center md:pt-24">
          <h1 className="type-headline tracking-display">{gone ? d.link.goneTitle : d.link.errorTitle}</h1>
          <p className="type-intro mx-auto mt-4 max-w-[40ch] text-[var(--text-2)]">{gone ? d.link.goneBody : d.link.errorBody}</p>
          <div className="mt-8 flex flex-wrap justify-center gap-4">
            {phone && (
              <a href={telHref(phone)} className="btn btn-primary">
                {d.link.call}
              </a>
            )}
            <Link href={`/${locale}`} className="link-arrow self-center text-[17px]">
              {d.link.home}
            </Link>
          </div>
        </div>
      </section>
    )
  }

  const carriers = carrierMap(catalog.carriers)
  const until = new Intl.DateTimeFormat(locale === "zh" ? "zh-CN" : "en-CA", {
    timeZone: "America/Toronto",
    hour: "numeric",
    minute: "2-digit",
    month: "short",
    day: "numeric",
  }).format(new Date(link.expiresAt))

  return (
    <section className="bg-[var(--bg-alt)] pb-24">
      <div className="mx-auto max-w-[980px] px-[22px] pt-12 md:pt-16">
        <h1 className="type-headline tracking-display">{d.link.headline}</h1>
        <p className="type-intro mt-3 max-w-[46ch] text-[var(--text-2)]">{d.link.intro}</p>

        <div className="mt-10 grid items-start gap-8 md:grid-cols-[minmax(0,1fr)_320px] md:gap-10">
          <div className="order-2 md:order-1">
            <InquiryForm
              locale={locale}
              d={{ form: d.form }}
              token={issueFormToken()}
              type={link.type}
              planId={plan.id}
              billing={plan.billing}
              link={{ token, prefill: link.prefill, terms: link.terms }}
            />
          </div>
          <div className="order-1 md:order-2">
            <SelectionSummary
              locale={locale}
              d={d}
              mobile={mobile}
              internet={internet}
              carrier={carriers.get(plan.carrierId)}
              order={{ note: link.order.note, validUntil: d.link.validUntil(until) }}
            />
          </div>
        </div>
      </div>
    </section>
  )
}
