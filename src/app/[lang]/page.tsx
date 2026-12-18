import Link from "next/link"

import type { Locale } from "@/lib/i18n"

import { homeCopy } from "@/lib/home-copy"
import { byInternetOrder, byMobileOrder, carrierMap, dealPlans, getCatalog } from "@/lib/catalog"
import { getDictionary } from "@/lib/dictionary"
import { telHref } from "@/lib/format"
import { pick } from "@/lib/i18n"

import { DealTile } from "@/components/deal-tile"
import { Dot } from "@/components/dot"
import { Gallery } from "@/components/gallery"
import { InternetPlanCard, MobilePlanCard } from "@/components/plan-cards"

export default async function HomePage(props: { params: Promise<{ lang: string }> }) {
  const locale = (await props.params).lang as Locale
  const d = getDictionary(locale)
  const catalog = await getCatalog()
  const carriers = carrierMap(catalog.carriers)
  const base = `/${locale}`

  const featuredMobile = (() => {
    const all = [...catalog.mobilePlans].sort(byMobileOrder)
    const f = all.filter((p) => p.featured)
    return (f.length >= 3 ? f : all).slice(0, 8)
  })()
  const featuredInternet = (() => {
    const all = [...catalog.internetPlans].sort(byInternetOrder)
    const f = all.filter((p) => p.featured)
    return (f.length >= 2 ? f : all).slice(0, 6)
  })()
  const deals = (() => {
    const f = catalog.promotions.filter((p) => p.featured)
    return (f.length ? f : catalog.promotions).slice(0, 4)
  })()
  const store = catalog.stores[0]
  // Marketing copy from 「官网文案」 in the admin, else the defaults
  const home = homeCopy(d, catalog.settings, locale)

  return (
    <>
      {/* ── Hero ─────────────────────────────────────────────────────────── */}
      <section className="overflow-hidden px-[22px] pb-16 pt-14 text-center md:pb-24 md:pt-20">
        <p className="type-eyebrow text-[var(--text-2)]">{home.eyebrow}</p>
        {/* One headline in two tones; the browser picks the line break */}
        <h1 className="type-hero tracking-display mx-auto mt-3 max-w-[16ch] text-balance">
          {home.titleA}
          {joinSpace(home.titleA, home.titleB) && " "}
          <span className="text-[var(--text-2)]">{home.titleB}</span>
        </h1>
        <p className="type-intro mx-auto mt-5 max-w-[40ch] text-balance text-[var(--text-2)]">{home.intro}</p>
        <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row sm:gap-4">
          <Link href={`${base}/mobile`} className="btn btn-primary">
            {home.ctaMobile}
          </Link>
          <Link href={`${base}/internet`} className="btn btn-secondary">
            {home.ctaInternet}
          </Link>
        </div>

        {/* Signature: the carrier lineup — every brand on one counter */}
        {catalog.carriers.length > 0 && (
          <nav aria-label={home.lineupLabel} className="reveal mx-auto mt-16 max-w-[1180px] md:mt-20">
            <h2 className="mb-6 text-[12px] font-semibold uppercase tracking-[0.08em] text-[var(--text-2)]">
              {home.lineupLabel}
            </h2>
            <ul className="flex flex-wrap items-center justify-center gap-x-7 gap-y-4 md:gap-x-9">
              {catalog.carriers.map((c) => (
                <li key={c.id}>
                  <Link
                    href={`${base}/mobile?carrier=${c.slug}`}
                    className="group flex items-center gap-2.5 text-[21px] font-semibold tracking-tight text-[var(--text-2)] transition-colors hover:text-[var(--text)] md:text-[24px] xl:text-[28px]"
                  >
                    <Dot color={c.brandColor} className="size-2.5 transition-transform group-hover:scale-125 md:size-3" />
                    {pick(c.name, c.nameZh, locale)}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        )}
      </section>

      {!catalog.ok && (
        <p role="status" className="mx-auto mb-16 max-w-[640px] rounded-2xl bg-[var(--bg-alt)] px-6 py-5 text-center text-[17px]">
          {d.plans.unavailable}
        </p>
      )}

      {/* ── Featured phone plans ─────────────────────────────────────────── */}
      {featuredMobile.length > 0 && (
        <section aria-labelledby="h-mobile" className="bg-[var(--bg-alt)] py-16 md:py-24">
          <div className="reveal mx-auto mb-8 flex max-w-[980px] flex-col gap-3 px-[22px] sm:flex-row sm:items-end sm:justify-between">
            <h2 id="h-mobile" className="type-headline tracking-display">
              {home.featuredTitle}
            </h2>
            <Link href={`${base}/mobile`} className="link-arrow shrink-0 text-[17px]">
              {home.featuredLink}
            </Link>
          </div>
          <Gallery label={home.featuredTitle} previous={d.a11y.previous} next={d.a11y.next}>
            {featuredMobile.map((p) => (
              <li key={p.id}>
                <MobilePlanCard plan={p} carrier={carriers.get(p.carrierId)} locale={locale} d={d} />
              </li>
            ))}
          </Gallery>
        </section>
      )}

      {/* ── Home internet (dark) ─────────────────────────────────────────── */}
      {featuredInternet.length > 0 && (
        <section
          aria-labelledby="h-internet"
          className="bg-black py-16 text-[#f5f5f7] [--link:#2997ff] [--text-2:#a1a1a6] md:py-24"
        >
          <div className="reveal mx-auto mb-8 max-w-[980px] px-[22px]">
            <h2 id="h-internet" className="type-headline tracking-display">
              {home.internetTitle}
            </h2>
            <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <p className="type-intro max-w-[40ch] text-[var(--text-2)]">{home.internetIntro}</p>
              <Link href={`${base}/internet`} className="link-arrow shrink-0 text-[17px]">
                {home.internetLink}
              </Link>
            </div>
          </div>
          <Gallery label={home.internetTitle} previous={d.a11y.previous} next={d.a11y.next} tone="dark">
            {featuredInternet.map((p) => (
              <li key={p.id}>
                <InternetPlanCard plan={p} carrier={carriers.get(p.carrierId)} locale={locale} d={d} tone="dark" />
              </li>
            ))}
          </Gallery>
        </section>
      )}

      {/* ── Deals: Apple-style tile grid ─────────────────────────────────── */}
      {deals.length > 0 && (
        <section aria-labelledby="h-deals" className="pt-16 md:pt-24">
          <div className="reveal mx-auto mb-8 flex max-w-[980px] flex-col gap-3 px-[22px] sm:flex-row sm:items-end sm:justify-between">
            <h2 id="h-deals" className="type-headline tracking-display">
              {home.dealsTitle}
            </h2>
            <Link href={`${base}/deals`} className="link-arrow shrink-0 text-[17px]">
              {home.dealsLink}
            </Link>
          </div>
          <div className="mx-auto grid max-w-[980px] gap-3 px-[22px] md:grid-cols-2">
            {deals.map((deal, i) => (
              <div
                key={deal.id}
                className={
                  deals.length % 2 === 1 && i === 0 ? "reveal md:col-span-2" : "reveal"
                }
              >
                <DealTile
                  deal={deal}
                  carrier={deal.carrierId ? carriers.get(deal.carrierId) : undefined}
                  locale={locale}
                  d={d}
                  plans={dealPlans(deal, catalog)}
                  size={deals.length % 2 === 1 && i === 0 ? "full" : "half"}
                />
              </div>
            ))}
          </div>
        </section>
      )}

      {/* ── Why us ──────────────────────────────────────────────────────── */}
      <section aria-labelledby="h-why" className="mx-auto max-w-[980px] px-[22px] py-16 md:py-24">
        <h2 id="h-why" className="type-headline tracking-display reveal mb-10 md:mb-14">
          {home.whyTitle}
        </h2>
        {/* Phones: icon beside the text, so the four reasons take one screen */}
        <ul className="grid gap-x-8 gap-y-7 sm:grid-cols-2 sm:gap-y-10 lg:grid-cols-4">
          {home.why.map((item, i) => (
            <li
              key={item.title}
              className="reveal max-sm:grid max-sm:grid-cols-[40px_1fr] max-sm:gap-x-4"
              style={{ transitionDelay: `${i * 80}ms` }}
            >
              <span className="max-sm:row-span-2 max-sm:pt-0.5">
                <WhyIcon index={i} />
              </span>
              <h3 className="text-[21px] font-semibold leading-[1.19] sm:mt-4">{item.title}</h3>
              <p className="mt-1 text-[17px] text-[var(--text-2)] sm:mt-2">{item.body}</p>
            </li>
          ))}
        </ul>
      </section>

      {/* ── Visit ───────────────────────────────────────────────────────── */}
      {store && (
        <section aria-labelledby="h-visit" className="bg-[var(--bg-alt)] px-[22px] py-16 text-center md:py-24">
          <h2 id="h-visit" className="type-headline tracking-display reveal">
            {home.visitTitle}
          </h2>
          <div className="reveal mx-auto mt-6 max-w-[42ch]">
            <p className="type-intro">{pick(store.nameEn, store.nameZh, locale)}</p>
            <p className="mt-1 text-[17px] text-[var(--text-2)]">
              {store.address}, {store.city} {store.province} {store.postalCode}
            </p>
            {store.hoursEn && (
              <p className="mt-1 text-[17px] text-[var(--text-2)]">{pick(store.hoursEn, store.hoursZh, locale)}</p>
            )}
            <div className="mt-6 flex flex-wrap items-center justify-center gap-x-6 gap-y-3">
              <Link href={`${base}/stores`} className="btn btn-primary">
                {home.visitLink}
              </Link>
              {store.phone && (
                <a href={telHref(store.phone)} className="link-arrow text-[17px]">
                  {store.phone}
                </a>
              )}
            </div>
          </div>
        </section>
      )}
    </>
  )
}

/** Simple line icons drawn to match 21px headings. */
function WhyIcon({ index }: { index: number }) {
  const paths = [
    // compare: two overlapping cards
    <g key="a">
      <rect x="4" y="8" width="16" height="22" rx="3" />
      <rect x="16" y="4" width="16" height="22" rx="3" />
    </g>,
    // keep number: sim card
    <g key="b">
      <path d="M10 4h12l6 6v20a2 2 0 0 1-2 2H10a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z" />
      <rect x="12" y="16" width="12" height="10" rx="1.5" />
    </g>,
    // language: speech bubbles
    <g key="c">
      <path d="M5 7h17a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-9l-5 4v-4H5a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2Z" />
      <path d="M27 14h3a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-2v4l-4-4h-7" />
    </g>,
    // help after: wrench-ish heart
    <g key="d">
      <path d="M18 31S5 23.5 5 14.5A6.5 6.5 0 0 1 18 11a6.5 6.5 0 0 1 13 3.5C31 23.5 18 31 18 31Z" />
    </g>,
  ]
  return (
    <svg
      viewBox="0 0 36 36"
      className="size-10 text-[var(--action)] dark:text-[var(--link)]"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinejoin="round"
      aria-hidden
    >
      {paths[index % paths.length]}
    </svg>
  )
}

/** CJK characters and full-width punctuation: no space is needed beside them */
const CJK = /[\u2e80-\u9fff\uf900-\ufaff\uff00-\uffef\u3000-\u303f]/

/**
 * Whether the two headline parts need a space between them. Decided by the
 * text itself, not the page language: 「所有运营商，」+「一站搞定。」 joins
 * as is, while "All the DEALS" + "IN ONE PLACE" needs a space on either page.
 */
function joinSpace(a: string, b: string) {
  const end = a.trimEnd().slice(-1)
  const start = b.trimStart().charAt(0)
  if (!end || !start) return false
  return !CJK.test(end) && !CJK.test(start)
}
