import "server-only"

import type { Locale } from "@/lib/i18n"

/** What a staff link opens: from the admin's internal API, never cached */
export type CustomerLink = {
  type: "MOBILE" | "INTERNET"
  planId: string
  locale: Locale
  prefill: {
    firstName: string | null
    lastName: string | null
    phone: string | null
    email: string | null
  }
  order: {
    carrier: string
    plan: string
    detail: string
    billing: "PREPAID" | "POSTPAID"
    price: number
    promoPrice: number | null
    promoMonths: number | null
    contractMonths: number | null
    simFee?: number | null
    esimFee?: number | null
    note: string | null
  }
  terms: string
  expiresAt: string
  submitBy: string
}

/** The link, "gone" (used / expired / revoked / unknown), or "error" */
export async function getCustomerLink(token: string, locale: Locale): Promise<CustomerLink | "gone" | "error"> {
  if (!/^[A-Za-z0-9_-]{32}$/.test(token)) return "gone"
  const base = process.env.ADMIN_API_URL?.replace(/\/$/, "")
  if (!base) return "error"
  try {
    const res = await fetch(`${base}/api/v1/links/${token}?locale=${locale}`, {
      headers: { Authorization: `Bearer ${process.env.INTERNAL_API_KEY}` },
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    })
    if (res.status === 404 || res.status === 410) return "gone"
    if (!res.ok) throw new Error(`admin ${res.status}`)
    return (await res.json()) as CustomerLink
  } catch (e) {
    console.error("Customer link lookup failed:", e)
    return "error"
  }
}
