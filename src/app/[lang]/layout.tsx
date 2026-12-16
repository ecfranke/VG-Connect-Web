import { notFound } from "next/navigation"

import "../globals.css"

import type { NavItem } from "@/components/global-nav"
import type { Metadata, Viewport } from "next"
import type { ReactNode } from "react"

import { getCatalog } from "@/lib/catalog"
import { getDictionary } from "@/lib/dictionary"
import { telHref } from "@/lib/format"
import { isLocale, pick } from "@/lib/i18n"

import { Footer } from "@/components/footer"
import { GlobalNav } from "@/components/global-nav"
import { RevealObserver } from "@/components/reveal"

// Pages without filters (home, deals, stores, contact) are cached and rebuilt
// at most every 60 s, or right away when the admin saves a change (the
// "catalog" tag). Pages that read the query string stay dynamic.
export const revalidate = 60

// Rendered on first visit (never at build time, when the admin may be down)
export function generateStaticParams() {
  return []
}

export async function generateMetadata(props: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await props.params
  if (!isLocale(lang)) return {}
  const d = getDictionary(lang)
  const { settings } = await getCatalog()
  const brand = pick(settings.storeNameEn, settings.storeNameZh, lang)
  return {
    metadataBase: new URL(process.env.SITE_URL ?? "http://localhost:3000"),
    title: { default: `${brand} — ${d.meta.title}`, template: `%s — ${brand}` },
    description: d.meta.description,
    alternates: {
      languages: { en: "/en", "zh-CN": "/zh" },
    },
    openGraph: { siteName: brand, type: "website", locale: lang === "zh" ? "zh_CN" : "en_CA" },
  }
}

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fafafc" },
    { media: "(prefers-color-scheme: dark)", color: "#161617" },
  ],
}

export default async function LocaleLayout(props: { children: ReactNode; params: Promise<{ lang: string }> }) {
  const { lang } = await props.params
  if (!isLocale(lang)) notFound()
  const locale = lang
  const d = getDictionary(locale)
  const catalog = await getCatalog()
  const base = `/${locale}`
  const carriers = catalog.carriers

  const mobileCarrierIds = new Set(catalog.mobilePlans.map((p) => p.carrierId))
  const internetCarrierIds = new Set(catalog.internetPlans.map((p) => p.carrierId))
  const techs = [...new Set(catalog.internetPlans.map((p) => p.technology))]
  const types = [...new Set(catalog.mobilePlans.map((p) => p.paymentOption))]

  const items: NavItem[] = [
    {
      id: "mobile",
      label: d.nav.mobile,
      href: `${base}/mobile`,
      groups: [
        {
          heading: d.flyout.shopMobile,
          large: true,
          links: [
            { label: d.flyout.allPlans, href: `${base}/mobile` },
            { label: d.flyout.latestDeals, href: `${base}/deals` },
            { label: d.flyout.requestCall, href: `${base}/get-started?type=mobile` },
          ],
        },
        {
          heading: d.flyout.byCarrier,
          links: carriers
            .filter((c) => mobileCarrierIds.has(c.id))
            .map((c) => ({ label: pick(c.name, c.nameZh, locale), href: `${base}/mobile?carrier=${c.slug}`, dot: c.brandColor })),
        },
        {
          heading: d.flyout.planTypes,
          links: types.map((t) => ({ label: d.plans.paymentOption[t], href: `${base}/mobile?type=${t.toLowerCase()}` })),
        },
      ],
    },
    {
      id: "internet",
      label: d.nav.internet,
      href: `${base}/internet`,
      groups: [
        {
          heading: d.flyout.shopInternet,
          large: true,
          links: [
            { label: d.flyout.allInternet, href: `${base}/internet` },
            { label: d.flyout.requestCall, href: `${base}/get-started?type=internet` },
          ],
        },
        {
          heading: d.flyout.byCarrier,
          links: carriers
            .filter((c) => internetCarrierIds.has(c.id))
            .map((c) => ({ label: pick(c.name, c.nameZh, locale), href: `${base}/internet?carrier=${c.slug}`, dot: c.brandColor })),
        },
        {
          heading: d.flyout.byTech,
          links: techs.map((t) => ({ label: d.plans.tech[t], href: `${base}/internet?tech=${t.toLowerCase()}` })),
        },
      ],
    },
    { id: "deals", label: d.nav.deals, href: `${base}/deals` },
    {
      id: "stores",
      label: d.nav.stores,
      href: `${base}/stores`,
      groups: [
        {
          heading: d.flyout.visit,
          large: true,
          links: [
            { label: d.flyout.findStore, href: `${base}/stores` },
            { label: d.flyout.requestCall, href: `${base}/get-started` },
          ],
        },
        ...(catalog.stores.length
          ? [
              {
                heading: d.nav.stores,
                links: catalog.stores.map((s) => ({ label: pick(s.nameEn, s.nameZh, locale), href: `${base}/stores#${s.id}` })),
              },
            ]
          : []),
      ],
    },
    { id: "contact", label: d.nav.support, href: `${base}/contact` },
  ].map((item) => ({ ...item, groups: item.groups?.filter((g) => g.links.length) }))

  return (
    <html lang={locale === "zh" ? "zh-CN" : "en-CA"}>
      <body>
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-full focus:bg-[var(--action)] focus:px-4 focus:py-2 focus:text-white"
        >
          {d.a11y.skip}
        </a>
        <GlobalNav
          locale={locale}
          brand={pick(catalog.settings.storeNameEn, catalog.settings.storeNameZh, locale)}
          items={items}
          phone={catalog.settings.phone ? telHref(catalog.settings.phone) : null}
          labels={{
            home: d.nav.home,
            menu: d.a11y.menu,
            closeMenu: d.a11y.closeMenu,
            back: d.a11y.back,
            showSubmenu: d.a11y.showSubmenu("{name}"),
            switchTo: d.a11y.switchTo,
            switchToLabel: d.a11y.switchToLabel,
            call: d.a11y.call,
          }}
        />
        <main id="main" tabIndex={-1} className="outline-none">
          {props.children}
        </main>
        <Footer locale={locale} d={d} catalog={catalog} />
        <RevealObserver />
      </body>
    </html>
  )
}
