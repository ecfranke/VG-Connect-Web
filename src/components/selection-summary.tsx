import Link from "next/link"

import type { Carrier, InternetPlan, MobilePlan, Promotion } from "@/lib/catalog"
import type { Dictionary } from "@/lib/dictionary"
import type { Locale } from "@/lib/i18n"

import { money, speed } from "@/lib/format"
import { pick, pickList } from "@/lib/i18n"

import { Dot } from "./dot"

/** Sticky summary card beside the form, like Apple's "Your bag" summary. */
export function SelectionSummary({
  locale,
  d,
  mobile,
  internet,
  deal,
  carrier,
}: {
  locale: Locale
  d: Dictionary
  mobile?: MobilePlan
  internet?: InternetPlan
  deal?: Promotion
  carrier?: Carrier
}) {
  const plan = mobile ?? internet
  const browseHref = internet ? `/${locale}/internet` : `/${locale}/mobile`

  return (
    <aside aria-labelledby="sel-h" className="rounded-[18px] bg-[var(--tile)] p-7 md:sticky md:top-6">
      <div className="flex items-center justify-between gap-3">
        <h2 id="sel-h" className="text-[14px] font-semibold text-[var(--text-2)]">
          {d.form.selected}
        </h2>
        {(plan || deal) && (
          <Link href={browseHref} className="text-[14px] text-[var(--link)] hover:underline">
            {d.form.change}
          </Link>
        )}
      </div>

      {plan ? (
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
              {plan.promoMonths ? `${d.plans.forMonths(plan.promoMonths)}${d.plans.sep}` : ""}
              {d.plans.then(money(plan.price, locale))}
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
        </div>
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
