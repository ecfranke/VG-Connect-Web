import Link from "next/link"
import clsx from "clsx"

import type { Carrier, Promotion } from "@/lib/catalog"
import type { Dictionary } from "@/lib/dictionary"
import type { Locale } from "@/lib/i18n"

import { date } from "@/lib/format"
import { pick } from "@/lib/i18n"

import { Dot } from "./dot"

/** Apple home-page style promo tile: centred headline, subhead, two actions. */
export function DealTile({
  deal,
  carrier,
  locale,
  d,
  size = "half",
}: {
  deal: Promotion
  carrier?: Carrier
  locale: Locale
  d: Dictionary
  size?: "half" | "full"
}) {
  const type = deal.category === "internet" ? "internet" : deal.category === "bundle" ? "general" : "mobile"
  const cta = pick(deal.ctaLabelEn, deal.ctaLabelZh, locale) || d.deals.cta
  const body = pick(deal.bodyEn, deal.bodyZh, locale)
  const listHref = deal.category === "internet" ? `/${locale}/internet` : `/${locale}/mobile`

  return (
    <article
      className={clsx(
        "flex flex-col items-center justify-start px-6 pb-12 pt-12 text-center md:pt-14",
        size === "full" ? "min-h-[440px] md:min-h-[500px]" : "min-h-[400px] md:min-h-[480px]",
        deal.theme === "dark" && "bg-black dark:bg-[#161617] text-[#f5f5f7] [--link:#2997ff] [--text-2:#a1a1a6]",
        deal.theme === "accent" && "bg-[#0071e3] text-white [--text-2:rgba(255,255,255,0.86)]",
        deal.theme === "light" && "bg-[var(--bg-alt)]"
      )}
    >
      {carrier && (
        <p className="mb-2 flex items-center gap-2 text-[14px] font-semibold">
          <Dot color={carrier.brandColor} />
          {pick(carrier.name, carrier.nameZh, locale)}
        </p>
      )}
      <h3 className={clsx("max-w-[18ch] text-balance", size === "full" ? "type-headline" : "type-title !text-[32px] md:!text-[40px]")}>
        {pick(deal.titleEn, deal.titleZh, locale)}
      </h3>
      {deal.subtitleEn && (
        <p className="type-intro mt-2 max-w-[34ch] text-balance text-[var(--text-2)]">
          {pick(deal.subtitleEn, deal.subtitleZh, locale)}
        </p>
      )}
      <div className="mt-5 flex flex-wrap items-center justify-center gap-x-6 gap-y-3">
        <Link
          href={`/${locale}/get-started?type=${type}&deal=${deal.id}`}
          className={clsx("btn", deal.theme === "accent" ? "bg-white text-[#0071e3] hover:bg-[#f5f5f7]" : "btn-primary")}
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
      {(body || deal.endsAt) && (
        <p className="mt-auto max-w-[46ch] pt-10 text-[12px] leading-[1.34] text-[var(--text-2)]">
          {deal.endsAt && <span>{d.deals.ends(date(deal.endsAt, locale))}. </span>}
          {body}
        </p>
      )}
    </article>
  )
}
