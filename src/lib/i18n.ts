export const locales = ["zh", "en"] as const
export type Locale = (typeof locales)[number]
export const defaultLocale: Locale = "en"

export function isLocale(value: string): value is Locale {
  return (locales as readonly string[]).includes(value)
}

/** Choose the Chinese field when browsing in Chinese and it's filled in. */
export function pick(en: string | null | undefined, zh: string | null | undefined, locale: Locale) {
  return (locale === "zh" && zh ? zh : en) ?? ""
}

export function pickList(en: string[], zh: string[], locale: Locale) {
  return locale === "zh" && zh.length ? zh : en
}
