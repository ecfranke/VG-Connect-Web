import "server-only"

import { cache } from "react"

// Types mirror the admin's GET /api/v1/catalog response

export type Carrier = {
  id: string
  slug: string
  name: string
  nameZh: string | null
  parentName: string | null
  brandColor: string
  logoUrl: string | null
}

type PlanBase = {
  id: string
  carrierId: string
  titleEn: string
  titleZh: string | null
  price: number
  promoPrice: number | null
  promoMonths: number | null
  contractMonths: number | null
  featuresEn: string[]
  featuresZh: string[]
  badgeEn: string | null
  badgeZh: string | null
  finePrintEn: string | null
  finePrintZh: string | null
  featured: boolean
  sortOrder: number
  /** Prepaid plans need contact + address; postpaid also birth date + ID */
  billing?: "PREPAID" | "POSTPAID"
}

export type MobilePlan = PlanBase & {
  dataEn: string
  dataZh: string | null
  network: string
  paymentOption: "BYOD" | "FINANCING" | "PREPAID"
  /** One-time SIM card fees (null = none; the admin already applied the carrier default) */
  simFee?: number | null
  esimFee?: number | null
}

export type InternetPlan = PlanBase & {
  technology: "FIBRE" | "CABLE" | "DSL" | "FIXED_WIRELESS" | "SATELLITE"
  downloadMbps: number
  uploadMbps: number
  dataCapEn: string
  dataCapZh: string | null
}

export type Promotion = {
  id: string
  carrierId: string | null
  titleEn: string
  titleZh: string | null
  subtitleEn: string | null
  subtitleZh: string | null
  /** Big text in the lower half of the tile ("$20 off"); optional */
  highlightEn?: string | null
  highlightZh?: string | null
  highlightNoteEn?: string | null
  highlightNoteZh?: string | null
  bodyEn: string | null
  bodyZh: string | null
  category: "mobile" | "internet" | "bundle"
  ctaLabelEn: string | null
  ctaLabelZh: string | null
  theme: "light" | "dark" | "accent"
  startsAt: string | null
  endsAt: string | null
  featured: boolean
  /** Plans this deal points at; empty = a standalone deal */
  mobilePlanIds?: string[]
  internetPlanIds?: string[]
}

export type DealPlans = { mobile: MobilePlan[]; internet: InternetPlan[]; count: number }

/** The deal's plans that are currently published (draft / removed ones drop out) */
export function dealPlans(deal: Promotion, catalog: Pick<Catalog, "mobilePlans" | "internetPlans">): DealPlans {
  const m = new Set(deal.mobilePlanIds ?? [])
  const i = new Set(deal.internetPlanIds ?? [])
  const mobile = catalog.mobilePlans.filter((p) => m.has(p.id))
  const internet = catalog.internetPlans.filter((p) => i.has(p.id))
  return { mobile, internet, count: mobile.length + internet.length }
}

/** Where a deal's main button goes */
export function dealHref(deal: Promotion, plans: DealPlans, locale: string) {
  if (plans.count === 1) {
    const [type, plan] = plans.mobile[0] ? ["mobile", plans.mobile[0]] : ["internet", plans.internet[0]]
    return `/${locale}/get-started?type=${type}&plan=${plan.id}&deal=${deal.id}`
  }
  if (plans.count > 1) return `/${locale}/deals/${deal.id}`
  const type = deal.category === "internet" ? "internet" : deal.category === "bundle" ? "general" : "mobile"
  return `/${locale}/get-started?type=${type}&deal=${deal.id}`
}

export type Store = {
  id: string
  nameEn: string
  nameZh: string | null
  address: string
  city: string
  province: string
  postalCode: string | null
  phone: string | null
  hoursEn: string | null
  hoursZh: string | null
  mapUrl: string | null
}

export type SiteSettings = {
  storeNameEn: string
  storeNameZh: string
  taglineEn: string
  taglineZh: string
  phone: string | null
  email: string | null
  disclaimerEn: string | null
  disclaimerZh: string | null
  /** Home page texts changed in the admin (官网文案); missing = default */
  homeCopy?: {
    zh?: Record<string, string>
    en?: Record<string, string>
  } | null
}

export type Catalog = {
  ok: boolean
  settings: SiteSettings
  carriers: Carrier[]
  mobilePlans: MobilePlan[]
  internetPlans: InternetPlan[]
  promotions: Promotion[]
  stores: Store[]
}

const FALLBACK_SETTINGS: SiteSettings = {
  storeNameEn: "VG Connect",
  storeNameZh: "VG Connect",
  taglineEn: "",
  taglineZh: "",
  phone: null,
  email: null,
  disclaimerEn: null,
  disclaimerZh: null,
}

/**
 * Loads the catalog from the admin over a private, key-authenticated request.
 * Cached for 60 s (and refreshed immediately when the admin saves a change).
 * If the admin is unreachable, the site still renders with an empty catalog.
 */
export const getCatalog = cache(async (): Promise<Catalog> => {
  const base = process.env.ADMIN_API_URL
  const key = process.env.INTERNAL_API_KEY
  const empty: Catalog = {
    ok: false,
    settings: FALLBACK_SETTINGS,
    carriers: [],
    mobilePlans: [],
    internetPlans: [],
    promotions: [],
    stores: [],
  }
  if (!base || !key) {
    console.error("ADMIN_API_URL or INTERNAL_API_KEY is not set")
    return empty
  }
  try {
    const res = await fetch(`${base.replace(/\/$/, "")}/api/v1/catalog`, {
      headers: { Authorization: `Bearer ${key}` },
      next: { revalidate: 60, tags: ["catalog"] },
      signal: AbortSignal.timeout(5000),
    })
    if (!res.ok) throw new Error(`catalog ${res.status}`)
    const data = await res.json()
    return {
      ok: true,
      settings: data.settings ?? FALLBACK_SETTINGS,
      carriers: data.carriers ?? [],
      mobilePlans: data.mobilePlans ?? [],
      internetPlans: data.internetPlans ?? [],
      promotions: data.promotions ?? [],
      stores: data.stores ?? [],
    }
  } catch (e) {
    console.error("Failed to load catalog:", e)
    return empty
  }
})

export function carrierMap(carriers: Carrier[]) {
  return new Map(carriers.map((c) => [c.id, c]))
}

/* ── Ordering ──────────────────────────────────────────────────────────────
 * The owner controls order with each item's 排序号 / sort order in the admin:
 * smaller numbers first. Ties fall back to price (mobile) or speed (internet).
 * Used everywhere plans are listed, so the home page and the plan pages agree.
 */
const price = (p: { price: number; promoPrice: number | null }) => p.promoPrice ?? p.price

export function byMobileOrder(a: MobilePlan, b: MobilePlan) {
  return a.sortOrder - b.sortOrder || price(a) - price(b)
}

export function byInternetOrder(a: InternetPlan, b: InternetPlan) {
  return a.sortOrder - b.sortOrder || b.downloadMbps - a.downloadMbps || price(a) - price(b)
}
