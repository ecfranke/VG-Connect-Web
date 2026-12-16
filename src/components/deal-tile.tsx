import Link from "next/link"
import clsx from "clsx"

import type { Carrier, DealPlans, Promotion } from "@/lib/catalog"
import type { Dictionary } from "@/lib/dictionary"
import type { Locale } from "@/lib/i18n"

import { dealHref } from "@/lib/catalog"
import { date, money, speed } from "@/lib/format"
import { pick } from "@/lib/i18n"

import { Dot } from "./dot"

/**
 * Apple home-page style promo tile: centred headline, subhead, two actions,
 * and — when the deal has one — a big highlight ("$20 off") filling the lower
 * half. Without a highlight the tile is only as tall as its content.
 */
export function DealTile({
  deal,
  carrier,
  locale,
  d,
  size = "half",
  plans,
}: {
  deal: Promotion
  carrier?: Carrier
  locale: Locale
  d: Dictionary
  size?: "half" | "full"
  /** Published plans the deal points at (see dealPlans) */
  plans?: DealPlans
}) {
  const linked = plans && plans.count > 0 ? plans : undefined
  const cta = pick(deal.ctaLabelEn, deal.ctaLabelZh, locale) || (linked ? d.deals.ctaPlans : d.deals.cta)
  const href = dealHref(deal, plans ?? { mobile: [], internet: [], count: 0 }, locale)
  const body = pick(deal.bodyEn, deal.bodyZh, locale)
  const listHref = deal.category === "internet" ? `/${locale}/internet` : `/${locale}/mobile`
  const typed = pick(deal.highlightEn ?? null, deal.highlightZh ?? null, locale)
  const typedNote = pick(deal.highlightNoteEn ?? null, deal.highlightNoteZh ?? null, locale)
  // No big text typed in: show the linked plan's price ("$35/mo." or "$35/月起")
  const auto = !typed && linked ? autoHighlight(linked, locale, d) : undefined
  const highlight = typed || auto
  // The caption belongs to its big text: an auto price gets its own caption
  const highlightNote = auto ? auto.note : typedNote

  return (
    <article
      className={clsx(
        "flex h-full flex-col items-center overflow-hidden rounded-[18px] px-6 pb-10 pt-12 text-center md:pt-14",
        // Without a big highlight, centre the content when the grid stretches
        // this tile to match a taller neighbour
        highlight ? "justify-start" : "justify-center",
        highlight && (size === "full" ? "md:min-h-[460px]" : "md:min-h-[440px]"),
        deal.theme === "dark" && "bg-black dark:bg-[#161617] text-[#f5f5f7] [--link:#2997ff] [--text-2:#a1a1a6]",
        // #0066CC: white text 5.6:1 (white at 86% on #0071E3 was 3.9:1)
        deal.theme === "accent" && "bg-[#0066cc] text-white [--text-2:#ffffff]",
        deal.theme === "light" && "bg-[var(--bg-alt)]"
      )}
    >
      {carrier && (
        <p className="mb-2 flex items-center gap-2 text-[14px] font-semibold">
          <Dot color={carrier.brandColor} />
          {pick(carrier.name, carrier.nameZh, locale)}
        </p>
      )}
      <h3 className={clsx("headline-keep max-w-[18ch] text-balance", size === "full" ? "type-headline" : "type-title !text-[32px] md:!text-[40px]")}>
        {pick(deal.titleEn, deal.titleZh, locale)}
      </h3>
      {deal.subtitleEn && (
        <p className="type-intro mt-2 max-w-[34ch] text-balance text-[var(--text-2)]">
          {pick(deal.subtitleEn, deal.subtitleZh, locale)}
        </p>
      )}
      <div className="mt-5 flex flex-wrap items-center justify-center gap-x-6 gap-y-3">
        <Link
          href={href}
          className={clsx("btn", deal.theme === "accent" ? "bg-white text-[#0066cc] hover:bg-[#f5f5f7]" : "btn-primary")}
        >
          {cta}
        </Link>
        <Link
          href={listHref}
          className={clsx("link-arrow", deal.theme === "accent" && "!text-white underline-offset-2")}
        >
          {d.plans.details}
        </Link>
      </div>
      {highlight && (
        <div className="my-auto py-10">
          <p className="headline-keep text-[clamp(40px,12vw,56px)] font-semibold leading-[1.05] tracking-[-0.03em] tabular-nums md:text-[72px]">
            {auto ? (
              <>
                {auto.prefix && <span className="text-[0.4em] tracking-[-0.01em]">{auto.prefix}</span>}
                {auto.price}
                <span className="text-[0.4em] tracking-[-0.01em]">{auto.suffix}</span>
              </>
            ) : (
              typed
            )}
          </p>
          {highlightNote && <p className="mt-2 text-[17px] text-[var(--text-2)]">{highlightNote}</p>}
        </div>
      )}
      {(body || deal.endsAt) && (
        <p className="mt-auto max-w-[46ch] pt-8 text-[12px] leading-[1.34] text-[var(--text-2)]">
          {deal.endsAt && <span>{d.deals.ends(date(deal.endsAt, locale))}. </span>}
          {body}
        </p>
      )}
    </article>
  )
}

function autoHighlight(plans: DealPlans, locale: Locale, d: Dictionary) {
  const all = [...plans.mobile, ...plans.internet]
  const low = Math.min(...all.map((p) => p.promoPrice ?? p.price))
  if (plans.count > 1)
    return {
      prefix: d.deals.fromPrefix,
      price: money(low, locale),
      suffix: d.deals.fromSuffix,
      note: d.deals.planCount(plans.count),
    }
  const m = plans.mobile[0]
  const i = plans.internet[0]
  const note = m
    ? `${pick(m.dataEn, m.dataZh, locale)} · ${m.network}`
    : (() => {
        const s = speed(i.downloadMbps)
        return `${s.value} ${s.unit} · ${d.plans.tech[i.technology]}`
      })()
  return { prefix: "", price: money(low, locale), suffix: d.plans.perMonth, note }
}
