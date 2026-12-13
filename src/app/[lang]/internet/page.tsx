import Link from "next/link"

import type { InternetPlan } from "@/lib/catalog"
import type { Locale } from "@/lib/i18n"
import type { Metadata } from "next"

import { carrierMap, getCatalog } from "@/lib/catalog"
import { getDictionary } from "@/lib/dictionary"
import { pick } from "@/lib/i18n"

import { FilterBar } from "@/components/filter-bar"
import { FinePrint } from "@/components/fine-print"
import { LocalNav } from "@/components/local-nav"
import { InternetPlanCard } from "@/components/plan-cards"

export async function generateMetadata(props: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const d = getDictionary((await props.params).lang as Locale)
  return { title: d.plans.internetTitle, description: d.plans.internetIntro }
}

const TECHS: InternetPlan["technology"][] = ["FIBRE", "CABLE", "FIXED_WIRELESS", "DSL", "SATELLITE"]

export default async function InternetPage(props: {
  params: Promise<{ lang: string }>
  searchParams: Promise<{ carrier?: string; tech?: string }>
}) {
  const locale = (await props.params).lang as Locale
  const sp = await props.searchParams
  const d = getDictionary(locale)
  const catalog = await getCatalog()
  const carriers = carrierMap(catalog.carriers)
  const base = `/${locale}/internet`

  const carrier = catalog.carriers.find((c) => c.slug === sp.carrier)
  const tech = TECHS.find((t) => t.toLowerCase() === sp.tech)

  const plans = catalog.internetPlans
    .filter((p) => !carrier || p.carrierId === carrier.id)
    .filter((p) => !tech || p.technology === tech)
    .sort((a, b) => b.downloadMbps - a.downloadMbps || (a.promoPrice ?? a.price) - (b.promoPrice ?? b.price))

  const href = (next: { carrier?: string; tech?: string }) => {
    const params = new URLSearchParams()
    const merged = { carrier: carrier?.slug, tech: tech?.toLowerCase(), ...next }
    if (merged.carrier) params.set("carrier", merged.carrier)
    if (merged.tech) params.set("tech", merged.tech)
    const q = params.toString()
    return q ? `${base}?${q}` : base
  }

  const withPlans = catalog.carriers.filter((c) => catalog.internetPlans.some((p) => p.carrierId === c.id))
  const techsPresent = TECHS.filter((t) => catalog.internetPlans.some((p) => p.technology === t))

  return (
    <>
      <LocalNav
        title={d.plans.internetTitle}
        titleHref={base}
        links={[
          { label: d.plans.all, href: base, active: !carrier && !tech },
          ...techsPresent.map((t) => ({
            label: d.plans.tech[t],
            href: `${base}?tech=${t.toLowerCase()}`,
            active: tech === t && !carrier,
          })),
        ]}
        cta={{ label: d.nav.getStarted, href: `/${locale}/get-started?type=internet` }}
      />

      <section className="bg-[var(--bg-alt)] pb-20 pt-12 md:pt-16">
        <div className="mx-auto max-w-[980px] px-[22px]">
          <h1 className="type-headline tracking-display">{d.plans.internetHeadline}</h1>
          <p className="type-intro mt-3 max-w-[48ch] text-[var(--text-2)]">{d.plans.internetIntro}</p>

          <div className="mt-10 grid gap-4">
            <FilterBar
              label={d.plans.carrier}
              options={[
                { label: d.plans.all, href: href({ carrier: "" }), active: !carrier },
                ...withPlans.map((c) => ({
                  label: pick(c.name, c.nameZh, locale),
                  href: href({ carrier: c.slug }),
                  active: carrier?.id === c.id,
                  dot: c.brandColor,
                })),
              ]}
            />
            {techsPresent.length > 1 && (
              <FilterBar
                label={d.plans.connection}
                options={[
                  { label: d.plans.all, href: href({ tech: "" }), active: !tech },
                  ...techsPresent.map((t) => ({
                    label: d.plans.tech[t],
                    href: href({ tech: t.toLowerCase() }),
                    active: tech === t,
                  })),
                ]}
              />
            )}
          </div>

          <p role="status" className="mt-8 text-[14px] text-[var(--text-2)]">
            {catalog.ok ? d.plans.count(plans.length) : d.plans.unavailable}
          </p>

          {plans.length > 0 ? (
            <ul className="mt-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {plans.map((p) => (
                <li key={p.id}>
                  <InternetPlanCard plan={p} carrier={carriers.get(p.carrierId)} locale={locale} d={d} />
                </li>
              ))}
            </ul>
          ) : (
            catalog.ok && (
              <div className="mt-4 rounded-[18px] bg-[var(--tile)] p-10 text-center">
                <p className="text-[17px]">{d.plans.none}</p>
                <Link href={base} className="link-arrow mt-3 text-[17px]">
                  {d.plans.clear}
                </Link>
              </div>
            )
          )}

          <FinePrint
            items={plans
              .map((p) => pick(p.finePrintEn, p.finePrintZh, locale))
              .filter((x, i, a) => x && a.indexOf(x) === i)}
          />
        </div>
      </section>
    </>
  )
}
