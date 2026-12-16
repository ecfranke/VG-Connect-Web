import Link from "next/link"
import clsx from "clsx"

import type { Carrier, InternetPlan, MobilePlan } from "@/lib/catalog"
import type { Dictionary } from "@/lib/dictionary"
import type { Locale } from "@/lib/i18n"

import { money, speed } from "@/lib/format"
import { pick, pickList } from "@/lib/i18n"

import { Dot } from "./dot"

type Tone = "light" | "dark"

function Price({
  price,
  promoPrice,
  promoMonths,
  contractMonths,
  locale,
  d,
}: {
  price: number
  promoPrice: number | null
  promoMonths: number | null
  contractMonths: number | null
  locale: Locale
  d: Dictionary
}) {
  const now = promoPrice ?? price
  return (
    <div>
      <p className="flex items-baseline gap-1 tabular-nums">
        <span className="text-[40px] font-semibold leading-none tracking-[-0.02em]">{money(now, locale)}</span>
        <span className="text-[17px] text-[var(--text-2)]">{d.plans.perMonth}</span>
      </p>
      <p className="mt-2 text-[14px] leading-[1.43] text-[var(--text-2)]">
        {promoPrice != null ? (
          <PromoNote price={price} promoMonths={promoMonths} locale={locale} d={d} />
        ) : contractMonths ? (
          d.plans.term(contractMonths)
        ) : (
          d.plans.noTerm
        )}
      </p>
    </div>
  )
}

/** Phones, list pages: the price sits on the same row as the data amount */
function PriceCompact({ price, promoPrice, locale, d }: { price: number; promoPrice: number | null; locale: Locale; d: Dictionary }) {
  return (
    <p className="flex shrink-0 items-baseline gap-1 tabular-nums md:hidden">
      <span className="text-[32px] font-semibold leading-none tracking-[-0.02em]">{money(promoPrice ?? price, locale)}</span>
      <span className="text-[14px] text-[var(--text-2)]">{d.plans.perMonth}</span>
    </p>
  )
}

/** Phones, list pages: what used to be under the price, joined to the spec line */
function priceNote(
  p: { price: number; promoPrice: number | null; promoMonths: number | null; contractMonths: number | null },
  locale: Locale,
  d: Dictionary
) {
  return p.promoPrice != null ? (
    <PromoNote price={p.price} promoMonths={p.promoMonths} locale={locale} d={d} />
  ) : p.contractMonths ? (
    d.plans.term(p.contractMonths)
  ) : (
    d.plans.noTerm
  )
}

function CarrierLine({ carrier, locale }: { carrier?: Carrier; locale: Locale }) {
  if (!carrier) return null
  return (
    <p className="flex items-center gap-2 text-[14px] font-semibold">
      <Dot color={carrier.brandColor} className="size-2.5" />
      {pick(carrier.name, carrier.nameZh, locale)}
    </p>
  )
}

function Badge({ text, tone }: { text: string; tone: Tone }) {
  return (
    <span
      className={clsx(
        "text-[12px] font-semibold uppercase tracking-[0.02em]",
        tone === "dark" ? "text-[#f5a623]" : "text-[#b64400] dark:text-[#ff9f0a]"
      )}
    >
      {text}
    </span>
  )
}

function Feature({ text, className }: { text: string; className?: string }) {
  return (
    <li className={clsx("flex gap-2.5", className)}>
      <svg viewBox="0 0 16 16" className="mt-[3px] size-3.5 shrink-0 text-[var(--success)]" aria-hidden>
        <path d="M3 8.5 6.4 12 13 4.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <span>{text}</span>
    </li>
  )
}

/**
 * Selling points. Phones show the first one and fold the rest into a native
 * <details> ("2 more"), which keeps a long plan list short and works without
 * JavaScript. From md up every point is listed.
 */
function Features({
  items,
  more,
  all,
  compact,
}: {
  items: string[]
  more: (n: number) => string
  all: (n: number) => string
  compact?: boolean
}) {
  if (!items.length) return null
  const [first, ...rest] = items.slice(0, 4)
  if (compact)
    // Phones, list pages: every selling point behind one "3 features" row
    return (
      <>
        <div className="border-t border-[var(--hairline)] pt-5 text-[14px] leading-[1.43] max-md:hidden">
          <ul className="grid gap-2">
            {items.slice(0, 4).map((f) => (
              <Feature key={f} text={f} />
            ))}
          </ul>
        </div>
        <details className="group border-t border-[var(--hairline)] text-[14px] leading-[1.43] md:hidden">
          <summary className="flex min-h-11 cursor-pointer list-none items-center gap-1 text-[var(--link)] [&::-webkit-details-marker]:hidden">
            {all(Math.min(items.length, 4))}
            <svg viewBox="0 0 12 12" className="size-3 transition-transform group-open:rotate-180" aria-hidden>
              <path d="m2.5 4.5 3.5 3.5 3.5-3.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </summary>
          <ul className="grid gap-2 pb-2">
            {items.slice(0, 4).map((f) => (
              <Feature key={f} text={f} />
            ))}
          </ul>
        </details>
      </>
    )
  return (
    <div className="border-t border-[var(--hairline)] pt-5 text-[14px] leading-[1.43]">
      <ul className="grid gap-2">
        <Feature text={first} />
        {rest.map((f) => (
          <Feature key={f} text={f} className="max-md:hidden" />
        ))}
      </ul>
      {rest.length > 0 && (
        <details className="group md:hidden">
          <summary className="mt-2 flex min-h-11 cursor-pointer list-none items-center gap-1 text-[var(--link)] [&::-webkit-details-marker]:hidden">
            {more(rest.length)}
            <svg viewBox="0 0 12 12" className="size-3 transition-transform group-open:rotate-180" aria-hidden>
              <path d="m2.5 4.5 3.5 3.5 3.5-3.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </summary>
          <ul className="grid gap-2 pb-1">
            {rest.map((f) => (
              <Feature key={f} text={f} />
            ))}
          </ul>
        </details>
      )}
    </div>
  )
}

/**
 * The carrier is already shown above the title, so drop it from the start of
 * the plan name: "Bell 5G+ Ultimate" under "● Bell" reads "5G+ Ultimate".
 * Display only — the stored name is unchanged.
 */
function withoutCarrier(title: string, carrier: Carrier | undefined) {
  if (!carrier) return title
  const names = [carrier.name, carrier.nameZh, carrier.name.split(" ")[0]]
    .filter((n): n is string => !!n && n.length >= 3)
    .sort((a, b) => b.length - a.length)
  for (const n of names) {
    if (title.toLowerCase().startsWith(n.toLowerCase())) {
      const rest = title.slice(n.length).replace(/^[\s\-–—·:：]+/, "")
      if (rest.length >= 2) return rest
    }
  }
  return title
}

export function MobilePlanCard({
  plan,
  carrier,
  locale,
  d,
  className,
  compact,
  dealId,
}: {
  plan: MobilePlan
  carrier?: Carrier
  locale: Locale
  d: Dictionary
  className?: string
  /** Plan list pages: a shorter card on phones (desktop unchanged) */
  compact?: boolean
  /** Chosen from a deal's page: carry the deal into the form */
  dealId?: string
}) {
  const badge = pick(plan.badgeEn, plan.badgeZh, locale)
  const title = withoutCarrier(pick(plan.titleEn, plan.titleZh, locale), carrier)
  return (
    <article
      aria-labelledby={`p-${plan.id}`}
      className={clsx(
        "flex h-full flex-col gap-6 rounded-[18px] bg-[var(--tile)] p-7 shadow-[0_2px_12px_rgba(0,0,0,0.04)] md:p-8",
        compact && "max-md:gap-4 max-md:p-5",
        className
      )}
    >
      <div className="grid gap-2">
        <div className="flex min-h-5 items-center justify-between gap-3">
          <CarrierLine carrier={carrier} locale={locale} />
          {badge && <Badge text={badge} tone="light" />}
        </div>
        <h3 id={`p-${plan.id}`} className="text-[17px] text-[var(--text-2)]">
          {title}
        </h3>
      </div>

      <div>
        <div className={clsx(compact && "max-md:flex max-md:items-baseline max-md:justify-between max-md:gap-4")}>
          <p
            className={clsx(
              "text-[48px] font-semibold leading-none tracking-[-0.03em] tabular-nums",
              compact && "max-md:min-w-0 max-md:text-[32px]"
            )}
          >
            {pick(plan.dataEn, plan.dataZh, locale)}
          </p>
          {compact && <PriceCompact {...plan} locale={locale} d={d} />}
        </div>
        <p className="mt-2 text-[14px] text-[var(--text-2)]">
          {plan.network} · {d.plans.paymentOption[plan.paymentOption]}
          {compact && (
            <span className="md:hidden">
              {" · "}
              {priceNote(plan, locale, d)}
            </span>
          )}
        </p>
      </div>

      <div className={clsx(compact && "max-md:hidden")}>
        <Price {...plan} locale={locale} d={d} />
      </div>

      <Features
        items={pickList(plan.featuresEn, plan.featuresZh, locale)}
        more={d.plans.moreFeatures}
        all={d.plans.allFeatures}
        compact={compact}
      />

      <div className={clsx("mt-auto pt-2", compact && "max-md:pt-0")}>
        <Link
          href={`/${locale}/get-started?type=mobile&plan=${plan.id}${dealId ? `&deal=${dealId}` : ""}`}
          className="btn btn-primary w-full"
          aria-describedby={`p-${plan.id}`}
        >
          {d.plans.choose}
        </Link>
      </div>
    </article>
  )
}

export function InternetPlanCard({
  plan,
  carrier,
  locale,
  d,
  tone = "light",
  className,
  compact,
  dealId,
}: {
  plan: InternetPlan
  carrier?: Carrier
  locale: Locale
  d: Dictionary
  tone?: Tone
  className?: string
  /** Plan list pages: a shorter card on phones (desktop unchanged) */
  compact?: boolean
  /** Chosen from a deal's page: carry the deal into the form */
  dealId?: string
}) {
  const down = speed(plan.downloadMbps)
  const up = speed(plan.uploadMbps)
  const badge = pick(plan.badgeEn, plan.badgeZh, locale)
  const title = withoutCarrier(pick(plan.titleEn, plan.titleZh, locale), carrier)
  return (
    <article
      aria-labelledby={`i-${plan.id}`}
      className={clsx(
        "flex h-full flex-col gap-6 rounded-[18px] p-7 md:p-8",
        tone === "dark"
          ? "bg-[#1d1d1f] text-[#f5f5f7] [--text-2:#a1a1a6] [--hairline:rgba(255,255,255,0.16)] [--text:#f5f5f7]"
          : "bg-[var(--tile)] shadow-[0_2px_12px_rgba(0,0,0,0.04)]",
        compact && "max-md:gap-4 max-md:p-5",
        className
      )}
    >
      <div className="grid gap-2">
        <div className="flex min-h-5 items-center justify-between gap-3">
          <CarrierLine carrier={carrier} locale={locale} />
          {badge && <Badge text={badge} tone={tone} />}
        </div>
        <h3 id={`i-${plan.id}`} className="text-[17px] text-[var(--text-2)]">
          {title}
        </h3>
      </div>

      <div>
        <div className={clsx(compact && "max-md:flex max-md:items-baseline max-md:justify-between max-md:gap-4")}>
          <p className="flex items-baseline gap-1.5 tabular-nums">
            <span className={clsx("text-[48px] font-semibold leading-none tracking-[-0.03em]", compact && "max-md:text-[32px]")}>
              {down.value}
            </span>
            <span className={clsx("text-[21px] font-semibold", compact && "max-md:text-[17px]")}>{down.unit}</span>
          </p>
          {compact && <PriceCompact {...plan} locale={locale} d={d} />}
        </div>
        <p className="mt-2 text-[14px] text-[var(--text-2)]">
          {d.plans.tech[plan.technology]} · {d.plans.upload} {up.value} {up.unit} ·{" "}
          {pick(plan.dataCapEn, plan.dataCapZh, locale)}
          {compact && (
            <span className="md:hidden">
              {" · "}
              {priceNote(plan, locale, d)}
            </span>
          )}
        </p>
      </div>

      <div className={clsx(compact && "max-md:hidden")}>
        <Price {...plan} locale={locale} d={d} />
      </div>

      <Features
        items={pickList(plan.featuresEn, plan.featuresZh, locale)}
        more={d.plans.moreFeatures}
        all={d.plans.allFeatures}
        compact={compact}
      />

      <div className={clsx("mt-auto pt-2", compact && "max-md:pt-0")}>
        <Link
          href={`/${locale}/get-started?type=internet&plan=${plan.id}${dealId ? `&deal=${dealId}` : ""}`}
          className="btn btn-primary w-full"
          aria-describedby={`i-${plan.id}`}
        >
          {d.plans.choose}
        </Link>
      </div>
    </article>
  )
}

/**
 * Under a discounted price. A promo length means the discount ends:
 * "for 24 months, then $85/mo." No length means it's permanent:
 * "Original price ~~$40/mo.~~"
 */
export function PromoNote({
  price,
  promoMonths,
  locale,
  d,
}: {
  price: number
  promoMonths: number | null
  locale: Locale
  d: Dictionary
}) {
  if (promoMonths) return <>{`${d.plans.forMonths(promoMonths)}${d.plans.sep}${d.plans.then(money(price, locale))}`}</>
  return (
    <>
      {d.plans.originalPrice} <s>{`${money(price, locale)}${d.plans.perMonth}`}</s>
    </>
  )
}
