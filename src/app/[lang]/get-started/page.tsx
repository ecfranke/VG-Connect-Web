import type { Locale } from "@/lib/i18n"
import type { Metadata } from "next"

import { carrierMap, dealPlans, getCatalog } from "@/lib/catalog"
import { getDictionary } from "@/lib/dictionary"
import { pick } from "@/lib/i18n"
import { issueFormToken } from "@/lib/security"

import { InquiryForm } from "@/components/inquiry-form"
import { SelectionSummary } from "@/components/selection-summary"

// Reads the query string (filters / chosen plan), so it renders per request
export const dynamic = "force-dynamic"

export async function generateMetadata(props: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const d = getDictionary((await props.params).lang as Locale)
  return { title: d.form.pageTitle, robots: { index: false } }
}

export default async function GetStartedPage(props: {
  params: Promise<{ lang: string }>
  searchParams: Promise<{ type?: string; plan?: string; deal?: string }>
}) {
  const locale = (await props.params).lang as Locale
  const sp = await props.searchParams
  const d = getDictionary(locale)
  const catalog = await getCatalog()
  const carriers = carrierMap(catalog.carriers)

  // Only accept plan/deal IDs that actually exist in the published catalog
  const mobile = sp.type !== "internet" ? catalog.mobilePlans.find((p) => p.id === sp.plan) : undefined
  const internet = sp.type === "internet" ? catalog.internetPlans.find((p) => p.id === sp.plan) : undefined
  const deal = catalog.promotions.find((p) => p.id === sp.deal)
  const plan = mobile ?? internet
  // Picked from a deal with several plans: 「更换」 goes back to that deal's plans
  const fromDeal = deal && plan ? dealPlans(deal, catalog) : undefined
  const changeHref =
    deal && fromDeal && fromDeal.count > 1 && [...fromDeal.mobile, ...fromDeal.internet].some((p) => p.id === plan?.id)
      ? `/${locale}/deals/${deal.id}`
      : undefined

  const type: "MOBILE" | "INTERNET" | "GENERAL" = internet || sp.type === "internet"
    ? "INTERNET"
    : mobile || sp.type === "mobile"
      ? "MOBILE"
      : "GENERAL"

  return (
    <section className="bg-[var(--bg-alt)] pb-24">
      <div className="mx-auto max-w-[980px] px-[22px] pt-12 md:pt-16">
        <h1 className="type-headline tracking-display">{d.form.headline}</h1>
        <p className="type-intro mt-3 max-w-[46ch] text-[var(--text-2)]">{d.form.intro}</p>

        <div className="mt-10 grid items-start gap-8 md:grid-cols-[minmax(0,1fr)_320px] md:gap-10">
          <div className="order-2 md:order-1">
            <InquiryForm
              locale={locale}
              d={{ form: d.form }}
              token={issueFormToken()}
              type={type}
              planId={plan?.id}
              dealTitle={deal ? deal.titleEn : undefined}
              billing={plan?.billing}
            />
          </div>
          <div className="order-1 md:order-2">
            <SelectionSummary
              locale={locale}
              d={d}
              mobile={mobile}
              internet={internet}
              deal={deal}
              changeHref={changeHref}
              carrier={plan ? carriers.get(plan.carrierId) : deal?.carrierId ? carriers.get(deal.carrierId) : undefined}
            />
          </div>
        </div>
      </div>
      {deal && <span className="sr-only">{pick(deal.titleEn, deal.titleZh, locale)}</span>}
    </section>
  )
}
