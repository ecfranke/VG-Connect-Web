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
          <>
            {promoMonths ? `${d.plans.forMonths(promoMonths)}${d.plans.sep}` : ""}
            {d.plans.then(money(price, locale))}
          </>
        ) : contractMonths ? (
          d.plans.term(contractMonths)
        ) : (
          d.plans.noTerm
        )}
      </p>
    </div>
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

function Features({ items }: { items: string[] }) {
  if (!items.length) return null
  return (
    <ul className="grid gap-2 border-t border-[var(--hairline)] pt-5 text-[14px] leading-[1.43]">
      {items.slice(0, 4).map((f) => (
        <li key={f} className="flex gap-2.5">
          <svg viewBox="0 0 16 16" className="mt-[3px] size-3.5 shrink-0 text-[var(--success)]" aria-hidden>
            <path d="M3 8.5 6.4 12 13 4.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <span>{f}</span>
        </li>
      ))}
    </ul>
  )
}

export function MobilePlanCard({
  plan,
  carrier,
  locale,
  d,
  className,
}: {
  plan: MobilePlan
  carrier?: Carrier
  locale: Locale
  d: Dictionary
  className?: string
}) {
  const badge = pick(plan.badgeEn, plan.badgeZh, locale)
  const title = pick(plan.titleEn, plan.titleZh, locale)
  return (
    <article
      aria-labelledby={`p-${plan.id}`}
      className={clsx(
        "flex h-full flex-col gap-6 rounded-[18px] bg-[var(--tile)] p-7 shadow-[0_2px_12px_rgba(0,0,0,0.04)] md:p-8",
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
        <p className="text-[48px] font-semibold leading-none tracking-[-0.03em] tabular-nums">
          {pick(plan.dataEn, plan.dataZh, locale)}
        </p>
        <p className="mt-2 text-[14px] text-[var(--text-2)]">
          {plan.network} · {d.plans.paymentOption[plan.paymentOption]}
        </p>
      </div>

      <Price {...plan} locale={locale} d={d} />

      <Features items={pickList(plan.featuresEn, plan.featuresZh, locale)} />

      <div className="mt-auto pt-2">
        <Link
          href={`/${locale}/get-started?type=mobile&plan=${plan.id}`}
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
}: {
  plan: InternetPlan
  carrier?: Carrier
  locale: Locale
  d: Dictionary
  tone?: Tone
  className?: string
}) {
  const down = speed(plan.downloadMbps)
  const up = speed(plan.uploadMbps)
  const badge = pick(plan.badgeEn, plan.badgeZh, locale)
  const title = pick(plan.titleEn, plan.titleZh, locale)
  return (
    <article
      aria-labelledby={`i-${plan.id}`}
      className={clsx(
        "flex h-full flex-col gap-6 rounded-[18px] p-7 md:p-8",
        tone === "dark"
          ? "bg-[#1d1d1f] text-[#f5f5f7] [--text-2:#a1a1a6] [--hairline:rgba(255,255,255,0.16)] [--text:#f5f5f7]"
          : "bg-[var(--tile)] shadow-[0_2px_12px_rgba(0,0,0,0.04)]",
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
        <p className="flex items-baseline gap-1.5 tabular-nums">
          <span className="text-[48px] font-semibold leading-none tracking-[-0.03em]">{down.value}</span>
          <span className="text-[21px] font-semibold">{down.unit}</span>
        </p>
        <p className="mt-2 text-[14px] text-[var(--text-2)]">
          {d.plans.tech[plan.technology]} · {d.plans.upload} {up.value} {up.unit} ·{" "}
          {pick(plan.dataCapEn, plan.dataCapZh, locale)}
        </p>
      </div>

      <Price {...plan} locale={locale} d={d} />

      <Features items={pickList(plan.featuresEn, plan.featuresZh, locale)} />

      <div className="mt-auto pt-2">
        <Link
          href={`/${locale}/get-started?type=internet&plan=${plan.id}`}
          className="btn btn-primary w-full"
          aria-describedby={`i-${plan.id}`}
        >
          {d.plans.choose}
        </Link>
      </div>
    </article>
  )
}
