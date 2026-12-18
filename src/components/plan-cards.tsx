import Link from "next/link"
import clsx from "clsx"

import type { Carrier, InternetPlan, MobilePlan } from "@/lib/catalog"
import type { Dictionary } from "@/lib/dictionary"
import type { Locale } from "@/lib/i18n"

import { money, simFees, speed } from "@/lib/format"
import { pick, pickList } from "@/lib/i18n"

import { Dot } from "./dot"
import { FeatureList } from "./feature-list"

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

/**
 * Plan grids: on wider screens the cards in a row share their row heights
 * (CSS subgrid), so prices, selling points and buttons line up across cards
 * even when one card has an extra line. Put this on the grid's <li>, and pass
 * `aligned` to the card. The card has five parts: heading, data, price,
 * selling points, button.
 */
export const ALIGNED_ITEM = "md:row-span-5 md:grid md:grid-rows-subgrid md:gap-6"
const alignedCard = "md:row-span-5 md:grid md:grid-rows-subgrid md:gap-6"

/** Selling points, listed once (see FeatureList) */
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
  const shown = items.slice(0, 4)
  if (!shown.length) return null
  return (
    <FeatureList
      items={shown}
      foldAll={compact}
      label={compact ? all(shown.length) : more(shown.length - 1)}
    />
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
  aligned,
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
  /** In a grid whose <li> has ALIGNED_ITEM: line up with the cards beside it */
  aligned?: boolean
}) {
  const badge = pick(plan.badgeEn, plan.badgeZh, locale)
  const title = withoutCarrier(pick(plan.titleEn, plan.titleZh, locale), carrier)
  const hasSimFee = simFees(plan, locale, d.plans.simPhysical).length > 0
  return (
    <article
      aria-labelledby={`p-${plan.id}`}
      className={clsx(
        "flex h-full flex-col gap-6 rounded-[18px] bg-[var(--tile)] p-7 shadow-[0_2px_12px_rgba(0,0,0,0.04)] md:p-8",
        compact && "max-md:gap-4 max-md:p-5",
        aligned && alignedCard,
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
            <DataAmount text={pick(plan.dataEn, plan.dataZh, locale)} />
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

      {/* Price and SIM fee are one part, so the selling points below start at
          the same height in every card of the row */}
      <div className={clsx("grid content-start gap-3", compact && !hasSimFee && "max-md:hidden")}>
        <div className={clsx(compact && "max-md:hidden")}>
          <Price {...plan} locale={locale} d={d} />
        </div>
        <SimFeeNote plan={plan} locale={locale} d={d} />
      </div>

      <div className="max-md:empty:hidden">
      <Features
        items={pickList(plan.featuresEn, plan.featuresZh, locale)}
        more={d.plans.moreFeatures}
        all={d.plans.allFeatures}
        compact={compact}
      />
      </div>

      <div className={clsx("mt-auto self-end pt-2", compact && "max-md:pt-0")}>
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
  aligned,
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
  /** In a grid whose <li> has ALIGNED_ITEM: line up with the cards beside it */
  aligned?: boolean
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
        aligned && alignedCard,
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

      <div className="max-md:empty:hidden">
      <Features
        items={pickList(plan.featuresEn, plan.featuresZh, locale)}
        more={d.plans.moreFeatures}
        all={d.plans.allFeatures}
        compact={compact}
      />
      </div>

      <div className={clsx("mt-auto self-end pt-2", compact && "max-md:pt-0")}>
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

/** "SIM 卡费（一次性） 实体 SIM $25 · eSIM $10" — nothing when there's no fee */
export function SimFeeNote({
  plan,
  locale,
  d,
  className,
}: {
  plan: { simFee?: number | null; esimFee?: number | null }
  locale: Locale
  d: Dictionary
  className?: string
}) {
  const fees = simFees(plan, locale, d.plans.simPhysical)
  if (!fees.length) return null
  // Each price stays in one piece; a narrow card wraps between them
  return (
    <p className={clsx("text-[14px] leading-[1.43] text-[var(--text-2)] tabular-nums", className)}>
      <span className="font-medium text-[var(--text)]">{d.plans.simFee}</span>{" "}
      {fees.map((f, i) => (
        <span key={f} className="whitespace-nowrap">
          {f}
          {i < fees.length - 1 && " · "}
        </span>
      ))}
    </p>
  )
}

/**
 * "160 GB 无限": the amount stays big, the words after it are set smaller and
 * kept whole, so a narrow card wraps "无限" as one piece instead of "无 / 限".
 */
function DataAmount({ text }: { text: string }) {
  const m = /^(\d[\d.,]*\s*[A-Za-z]{1,3})\s+(.+)$/.exec(text.trim())
  if (!m) return <span className="headline-keep">{text}</span>
  return (
    <>
      <span className="whitespace-nowrap">{m[1]}</span>{" "}
      <span className="inline-block whitespace-nowrap text-[0.5em] tracking-[-0.01em]">{m[2]}</span>
    </>
  )
}
