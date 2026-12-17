import type { Locale } from "./i18n"

export function money(value: number, locale: Locale) {
  const whole = Number.isInteger(value)
  return new Intl.NumberFormat(locale === "zh" ? "zh-CN" : "en-CA", {
    style: "currency",
    currency: "CAD",
    currencyDisplay: "narrowSymbol",
    minimumFractionDigits: whole ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(value)
}

export function speed(mbps: number) {
  if (mbps >= 1000) {
    const g = mbps / 1000
    return { value: g.toLocaleString("en", { maximumFractionDigits: 1 }), unit: "Gbps" }
  }
  return { value: String(mbps), unit: "Mbps" }
}

export function date(value: string, locale: Locale) {
  return new Intl.DateTimeFormat(locale === "zh" ? "zh-CN" : "en-CA", {
    month: "long",
    day: "numeric",
    timeZone: "America/Toronto",
  }).format(new Date(value))
}

export function telHref(phone: string) {
  const digits = phone.replace(/\D/g, "")
  return `tel:+${digits.length === 10 ? `1${digits}` : digits}`
}

/** ["Physical SIM $25", "eSIM $10"] — empty when the plan charges no SIM fee */
export function simFees(
  p: { simFee?: number | null; esimFee?: number | null },
  locale: Locale,
  physical: string
) {
  return [
    p.simFee ? `${physical} ${money(p.simFee, locale)}` : null,
    p.esimFee ? `eSIM ${money(p.esimFee, locale)}` : null,
  ].filter((s): s is string => s != null)
}

/** "Mon–Fri 10–8 · Sat 10–6 · Sun 12–5" → one entry per line */
export function hourLines(text: string) {
  return text
    .split(/\s*[·•|]\s*|\n/)
    .map((s) => s.trim())
    .filter(Boolean)
}
