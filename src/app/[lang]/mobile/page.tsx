import Link from "next/link"

import type { Locale } from "@/lib/i18n"
import type { Metadata } from "next"

import { carrierMap, getCatalog } from "@/lib/catalog"
import { getDictionary } from "@/lib/dictionary"
import { pick } from "@/lib/i18n"

import { FilterBar } from "@/components/filter-bar"
import { FinePrint } from "@/components/fine-print"
import { LocalNav } from "@/components/local-nav"
import { MobilePlanCard } from "@/components/plan-cards"

export async function generateMetadata(props: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const d = getDictionary((await props.params).lang as Locale)
  return { title: d.plans.mobileTitle, description: d.plans.mobileIntro }
}

const TYPES = ["byod", "financing", "prepaid"] as const

export default async function MobilePage(props: {
  params: Promise<{ lang: string }>
  searchParams: Promise<{ carrier?: string; type?: string }>
}) {
  const locale = (await props.params).lang as Locale
  const sp = await props.searchParams
  const d = getDictionary(locale)
  const catalog = await getCatalog()
  const carriers = carrierMap(catalog.carriers)
  const base = `/${locale}/mobile`

  const carrier = catalog.carriers.find((c) => c.slug === sp.carrier)
  const type = TYPES.find((t) => t === sp.type)

  const plans = catalog.mobilePlans
    .filter((p) => !carrier || p.carrierId === carrier.id)
    .filter((p) => !type || p.paymentOption === type.toUpperCase())
    .sort((a, b) => (a.promoPrice ?? a.price) - (b.promoPrice ?? b.price))

  const href = (next: { carrier?: string; type?: string }) => {
    const params = new URLSearchParams()
    const merged = { carrier: carrier?.slug, type, ...next }
    if (merged.carrier) params.set("carrier", merged.carrier)
    if (merged.type) params.set("type", merged.type)
    const q = params.toString()
    return q ? `${base}?${q}` : base
  }

  const withPlans = catalog.carriers.filter((c) => catalog.mobilePlans.some((p) => p.carrierId === c.id))
  const typesPresent = TYPES.filter((t) => catalog.mobilePlans.some((p) => p.paymentOption === t.toUpperCase()))

  return (
    <>
      <LocalNav
        title={d.plans.mobileTitle}
        titleHref={base}
        links={[
          { label: d.plans.all, href: base, active: !carrier && !type },
          ...typesPresent.map((t) => ({
            label: d.plans.paymentOption[t.toUpperCase() as "BYOD"],
            href: `${base}?type=${t}`,
            active: type === t && !carrier,
          })),
        ]}
        cta={{ label: d.nav.getStarted, href: `/${locale}/get-started?type=mobile` }}
      />

      <section className="bg-[var(--bg-alt)] pb-20 pt-12 md:pt-16">
        <div className="mx-auto max-w-[980px] px-[22px]">
          <h1 className="type-headline tracking-display">{d.plans.mobileHeadline}</h1>
          <p className="type-intro mt-3 max-w-[48ch] text-[var(--text-2)]">{d.plans.mobileIntro}</p>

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
            {typesPresent.length > 1 && (
              <FilterBar
                label={d.plans.planType}
                options={[
                  { label: d.plans.all, href: href({ type: "" }), active: !type },
                  ...typesPresent.map((t) => ({
                    label: d.plans.paymentOption[t.toUpperCase() as "BYOD"],
                    href: href({ type: t }),
                    active: type === t,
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
                  <MobilePlanCard plan={p} carrier={carriers.get(p.carrierId)} locale={locale} d={d} />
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
