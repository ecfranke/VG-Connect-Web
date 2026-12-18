import Link from "next/link"
import { notFound } from "next/navigation"

import type { Locale } from "@/lib/i18n"
import type { Metadata } from "next"

import { carrierMap, dealHref, dealPlans, getCatalog } from "@/lib/catalog"
import { getDictionary } from "@/lib/dictionary"
import { date } from "@/lib/format"
import { pick } from "@/lib/i18n"

import { Dot } from "@/components/dot"
import { LocalNav } from "@/components/local-nav"
import { ALIGNED_ITEM, InternetPlanCard, MobilePlanCard } from "@/components/plan-cards"

// Cached on first visit, like the rest of the site
export function generateStaticParams() {
  return []
}

type Props = { params: Promise<{ lang: string; id: string }> }

async function load(id: string) {
  const catalog = await getCatalog()
  const deal = catalog.promotions.find((p) => p.id === id)
  return deal ? { catalog, deal } : null
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { lang, id } = await props.params
  const found = await load(id)
  if (!found) return {}
  const locale = lang as Locale
  return {
    title: pick(found.deal.titleEn, found.deal.titleZh, locale),
    description: found.deal.subtitleEn ? pick(found.deal.subtitleEn, found.deal.subtitleZh, locale) : undefined,
  }
}

/** A deal that points at several plans: the customer picks one here. */
export default async function DealPage(props: Props) {
  const { lang, id } = await props.params
  const locale = lang as Locale
  const found = await load(id)
  if (!found) notFound()
  const { catalog, deal } = found
  const d = getDictionary(locale)
  const carriers = carrierMap(catalog.carriers)
  const carrier = deal.carrierId ? carriers.get(deal.carrierId) : undefined
  const plans = dealPlans(deal, catalog)
  const body = pick(deal.bodyEn, deal.bodyZh, locale)
  // The deal's big text ("$20 off") — the point of the deal, so it leads here too
  const highlight = pick(deal.highlightEn ?? null, deal.highlightZh ?? null, locale)
  const highlightNote = pick(deal.highlightNoteEn ?? null, deal.highlightNoteZh ?? null, locale)

  return (
    <>
      <LocalNav
        title={d.deals.title}
        titleHref={`/${locale}/deals`}
        links={[]}
        // Not sure which plan? A general inquiry about this deal
        cta={{ label: d.nav.getStarted, href: dealHref(deal, { mobile: [], internet: [], count: 0 }, locale) }}
      />

      <section className="px-[22px] pb-12 pt-14 text-center md:pb-16 md:pt-20">
        {carrier && (
          <p className="mb-3 flex items-center justify-center gap-2 text-[17px] font-semibold">
            <Dot color={carrier.brandColor} />
            {pick(carrier.name, carrier.nameZh, locale)}
          </p>
        )}
        <h1 className="type-hero tracking-display headline-keep mx-auto max-w-[16ch] text-balance">
          {pick(deal.titleEn, deal.titleZh, locale)}
        </h1>
        {deal.subtitleEn && (
          <p className="type-intro mx-auto mt-4 max-w-[40ch] text-balance text-[var(--text-2)]">
            {pick(deal.subtitleEn, deal.subtitleZh, locale)}
          </p>
        )}
        {highlight && (
          <div className="mt-8 md:mt-10">
            <p className="headline-keep text-[clamp(48px,14vw,64px)] font-semibold leading-[1.05] tracking-[-0.03em] tabular-nums md:text-[80px]">
              {highlight}
            </p>
            {highlightNote && <p className="mt-2 text-[17px] text-[var(--text-2)] md:text-[21px]">{highlightNote}</p>}
          </div>
        )}
        {(body || deal.endsAt) && (
          <p className="mx-auto mt-8 max-w-[60ch] text-[14px] leading-[1.43] text-[var(--text-2)]">
            {deal.endsAt && <span>{d.deals.ends(date(deal.endsAt, locale))}. </span>}
            {body}
          </p>
        )}
      </section>

      <section aria-labelledby="h-choose" className="bg-[var(--bg-alt)] pb-20 pt-12 md:pt-16">
        <div className="mx-auto max-w-[980px] px-[22px]">
          {plans.count > 0 ? (
            <>
              <h2 id="h-choose" className="type-headline tracking-display">
                {d.deals.choose}
              </h2>
              <p className="type-intro mt-3 max-w-[48ch] text-[var(--text-2)]">{d.deals.chooseIntro}</p>
              <ul className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {plans.mobile.map((p) => (
                  <li key={p.id} className={ALIGNED_ITEM}>
                    <MobilePlanCard plan={p} carrier={carriers.get(p.carrierId)} locale={locale} d={d} compact aligned dealId={deal.id} />
                  </li>
                ))}
                {plans.internet.map((p) => (
                  <li key={p.id} className={ALIGNED_ITEM}>
                    <InternetPlanCard plan={p} carrier={carriers.get(p.carrierId)} locale={locale} d={d} compact aligned dealId={deal.id} />
                  </li>
                ))}
              </ul>
            </>
          ) : (
            // Its plans were all unpublished: back to a standalone deal
            <div className="rounded-[18px] bg-[var(--tile)] p-10 text-center">
              <h2 id="h-choose" className="sr-only">
                {d.deals.cta}
              </h2>
              <Link href={dealHref(deal, plans, locale)} className="btn btn-primary">
                {pick(deal.ctaLabelEn, deal.ctaLabelZh, locale) || d.deals.cta}
              </Link>
            </div>
          )}
          <p className="mt-10">
            <Link href={`/${locale}/deals`} className="link-arrow text-[17px]">
              {d.deals.all}
            </Link>
          </p>
        </div>
      </section>
    </>
  )
}
