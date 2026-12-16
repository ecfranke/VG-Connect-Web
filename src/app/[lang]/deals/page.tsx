import type { Locale } from "@/lib/i18n"
import type { Metadata } from "next"

import { carrierMap, dealPlans, getCatalog } from "@/lib/catalog"
import { getDictionary } from "@/lib/dictionary"

import { DealTile } from "@/components/deal-tile"

export async function generateMetadata(props: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const d = getDictionary((await props.params).lang as Locale)
  return { title: d.deals.title, description: d.deals.intro }
}

export default async function DealsPage(props: { params: Promise<{ lang: string }> }) {
  const locale = (await props.params).lang as Locale
  const d = getDictionary(locale)
  const catalog = await getCatalog()
  const carriers = carrierMap(catalog.carriers)
  const deals = catalog.promotions

  return (
    <>
      <section className="px-[22px] pb-12 pt-14 text-center md:pb-16 md:pt-20">
        <h1 className="type-hero tracking-display mx-auto max-w-[14ch]">{d.deals.headline}</h1>
        <p className="type-intro mx-auto mt-4 max-w-[40ch] text-balance text-[var(--text-2)]">{d.deals.intro}</p>
      </section>

      {deals.length === 0 ? (
        <p role="status" className="mx-auto mb-24 max-w-[640px] rounded-2xl bg-[var(--bg-alt)] px-6 py-8 text-center text-[17px]">
          {catalog.ok ? d.deals.none : d.plans.unavailable}
        </p>
      ) : (
        <div className="mx-auto grid max-w-[980px] gap-3 px-[22px] pb-16 md:grid-cols-2">
          {deals.map((deal, i) => {
            const full = deals.length % 2 === 1 && i === 0
            return (
              <div key={deal.id} className={full ? "reveal md:col-span-2" : "reveal"}>
                <DealTile
                  deal={deal}
                  carrier={deal.carrierId ? carriers.get(deal.carrierId) : undefined}
                  locale={locale}
                  d={d}
                  plans={dealPlans(deal, catalog)}
                  size={full ? "full" : "half"}
                />
              </div>
            )
          })}
        </div>
      )}
    </>
  )
}
