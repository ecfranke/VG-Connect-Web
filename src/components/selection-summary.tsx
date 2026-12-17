import Link from "next/link"

import type { Carrier, InternetPlan, MobilePlan, Promotion } from "@/lib/catalog"
import type { Dictionary } from "@/lib/dictionary"
import type { Locale } from "@/lib/i18n"

import { money, speed } from "@/lib/format"
import { pick, pickList } from "@/lib/i18n"

import { Dot } from "./dot"
import { PromoNote, SimFeeNote } from "./plan-cards"

/** Sticky summary card beside the form, like Apple's "Your bag" summary. */
export function SelectionSummary({
  locale,
  d,
  mobile,
  internet,
  deal,
  carrier,
  order,
  changeHref,
}: {
  locale: Locale
  d: Dictionary
  mobile?: MobilePlan
  internet?: InternetPlan
  deal?: Promotion
  carrier?: Carrier
  /** Opened from a staff link: an order to confirm, not a choice to change */
  order?: { note: string | null; validUntil: string }
  /** Where 「更换」 goes; defaults to the plan list */
  changeHref?: string
}) {
  const plan = mobile ?? internet
  const browseHref = changeHref ?? (internet ? `/${locale}/internet` : `/${locale}/mobile`)
  const title = order ? d.link.orderTitle : d.form.selected

  const planDetails = plan ? (
        <div className="mt-4">
          {carrier && (
            <p className="flex items-center gap-2 text-[14px] font-semibold">
              <Dot color={carrier.brandColor} className="size-2.5" />
              {pick(carrier.name, carrier.nameZh, locale)}
            </p>
          )}
          <p className="type-title mt-1">{pick(plan.titleEn, plan.titleZh, locale)}</p>
          <p className="mt-1 text-[17px] text-[var(--text-2)]">
            {mobile && `${pick(mobile.dataEn, mobile.dataZh, locale)} · ${mobile.network}`}
            {internet &&
              (() => {
                const s = speed(internet.downloadMbps)
                return `${s.value} ${s.unit} · ${d.plans.tech[internet.technology]}`
              })()}
          </p>
          <p className="mt-5 flex items-baseline gap-1 tabular-nums">
            <span className="text-[32px] font-semibold leading-none">{money(plan.promoPrice ?? plan.price, locale)}</span>
            <span className="text-[17px] text-[var(--text-2)]">{d.plans.perMonth}</span>
          </p>
          {plan.promoPrice != null && (
            <p className="mt-1.5 text-[14px] text-[var(--text-2)]">
              <PromoNote price={plan.price} promoMonths={plan.promoMonths ?? null} locale={locale} d={d} />
            </p>
          )}
          {mobile && <SimFeeNote plan={mobile} locale={locale} d={d} className="mt-1.5" />}
          {deal && (
            <p className="mt-5 rounded-xl bg-[var(--bg-alt)] px-4 py-3 text-[14px] leading-[1.43]">
              <span className="font-semibold">{d.deals.applied}</span>
              <span className="text-[var(--text-2)]"> · {pick(deal.titleEn, deal.titleZh, locale)}</span>
            </p>
          )}
          <ul className="mt-5 grid gap-1.5 border-t border-[var(--hairline)] pt-5 text-[14px]">
            {pickList(plan.featuresEn, plan.featuresZh, locale)
              .slice(0, 4)
              .map((f) => (
                <li key={f}>{f}</li>
              ))}
          </ul>
          {plan.billing && (
            <p className="mt-5 rounded-xl bg-[var(--bg-alt)] px-4 py-3 text-[14px] leading-[1.43]">
              <span className="font-semibold">{d.form.billing[plan.billing]}</span>
              <span className="text-[var(--text-2)]"> · {d.form.billingNeeds[plan.billing]}</span>
            </p>
          )}
          {order?.note && (
            <div className="mt-5 border-t border-[var(--hairline)] pt-5">
              <p className="text-[14px] font-semibold text-[var(--text-2)]">{d.link.noteTitle}</p>
              <p className="mt-1.5 whitespace-pre-line text-[14px] leading-[1.5]">{order.note}</p>
            </div>
          )}
          {order && <p className="mt-5 text-[12px] text-[var(--text-2)]">{order.validUntil}</p>}
        </div>
  ) : null

  // Phones, like the Apple Store's bag: one row with the plan and price that
  // opens to the full summary, so the form starts on the first screen. A
  // customer link (an order to confirm) opens already expanded.
  if (plan && planDetails)
    return (
      <>
        <details open={!!order} className="group rounded-[18px] bg-[var(--tile)] md:hidden">
          <summary className="flex min-h-14 cursor-pointer list-none items-center gap-4 px-5 py-4 [&::-webkit-details-marker]:hidden">
            <span className="min-w-0 flex-1">
              <span className="block text-[12px] font-semibold text-[var(--text-2)]">{title}</span>
              <span className="mt-0.5 flex items-center gap-2 text-[17px] font-semibold">
                {carrier && <Dot color={carrier.brandColor} className="size-2.5 shrink-0" />}
                <span className="truncate">{pick(plan.titleEn, plan.titleZh, locale)}</span>
              </span>
            </span>
            <span className="shrink-0 text-end">
              <span className="block text-[17px] font-semibold tabular-nums">
                {money(plan.promoPrice ?? plan.price, locale)}
                <span className="text-[14px] font-normal text-[var(--text-2)]">{d.plans.perMonth}</span>
              </span>
              <span className="mt-0.5 flex items-center justify-end gap-1 text-[12px] text-[var(--link)]">
                <span className="group-open:hidden">{d.form.showSummary}</span>
                <span className="hidden group-open:inline">{d.form.hideSummary}</span>
                <svg viewBox="0 0 12 12" className="size-3 transition-transform group-open:rotate-180" aria-hidden>
                  <path d="m2.5 4.5 3.5 3.5 3.5-3.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </span>
            </span>
          </summary>
          <div className="border-t border-[var(--hairline)] px-5 pb-6">
            {!order && (
              <p className="pt-4 text-end">
                <Link href={browseHref} className="text-[14px] text-[var(--link)] hover:underline">
                  {d.form.change}
                </Link>
              </p>
            )}
            {planDetails}
          </div>
        </details>
        <aside aria-labelledby="sel-h" className="hidden rounded-[18px] bg-[var(--tile)] p-7 md:sticky md:top-6 md:block">
          <div className="flex items-center justify-between gap-3">
            <h2 id="sel-h" className="text-[14px] font-semibold text-[var(--text-2)]">
              {title}
            </h2>
            {!order && (
              <Link href={browseHref} className="relative text-[14px] text-[var(--link)] before:absolute before:-inset-x-3 before:-inset-y-3 before:content-[''] hover:underline">
                {d.form.change}
              </Link>
            )}
          </div>
          {planDetails}
        </aside>
      </>
    )

  return (
    <aside aria-labelledby="sel-h" className="rounded-[18px] bg-[var(--tile)] p-7 md:sticky md:top-6">
      <div className="flex items-center justify-between gap-3">
        <h2 id="sel-h" className="text-[14px] font-semibold text-[var(--text-2)]">
          {order ? d.link.orderTitle : d.form.selected}
        </h2>
        {(plan || deal) && !order && (
          <Link href={browseHref} className="relative text-[14px] text-[var(--link)] before:absolute before:-inset-x-3 before:-inset-y-3 before:content-[''] hover:underline">
            {d.form.change}
          </Link>
        )}
      </div>

      {plan ? (
        planDetails
      ) : deal ? (
        <div className="mt-4">
          <p className="type-title">{pick(deal.titleEn, deal.titleZh, locale)}</p>
          {deal.subtitleEn && (
            <p className="mt-2 text-[17px] text-[var(--text-2)]">{pick(deal.subtitleEn, deal.subtitleZh, locale)}</p>
          )}
        </div>
      ) : (
        <div className="mt-4">
          <p className="text-[17px]">{d.form.noSelection}</p>
          <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2">
            <Link href={`/${locale}/mobile`} className="link-arrow text-[17px]">
              {d.nav.mobile}
            </Link>
            <Link href={`/${locale}/internet`} className="link-arrow text-[17px]">
              {d.nav.internet}
            </Link>
          </div>
        </div>
      )}
    </aside>
  )
}
