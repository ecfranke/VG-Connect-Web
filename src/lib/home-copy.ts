import type { Dictionary } from "@/lib/dictionary"
import type { SiteSettings } from "@/lib/catalog"
import type { Locale } from "@/lib/i18n"

/**
 * The home page's texts: what the admin set in 「官网文案」, else the
 * built-in default. The headline comes in two parts (the second in grey);
 * the browser breaks the line to fit.
 */
export function homeCopy(d: Dictionary, settings: SiteSettings, locale: Locale) {
  const o = settings.homeCopy?.[locale] ?? {}
  const pick = (key: string, fallback: string) => {
    const v = typeof o[key] === "string" ? o[key].trim() : ""
    return v || fallback
  }
  const h = d.home
  const [titleA = "", titleB = ""] = h.title.split("\n")
  return {
    eyebrow: pick("eyebrow", h.eyebrow),
    titleA: pick("titleA", titleA),
    titleB: pick("titleB", titleB),
    intro: pick("intro", h.intro),
    ctaMobile: pick("ctaMobile", h.ctaMobile),
    ctaInternet: pick("ctaInternet", h.ctaInternet),
    lineupLabel: pick("lineupLabel", h.lineupLabel),
    featuredTitle: pick("featuredTitle", h.featuredTitle),
    featuredLink: pick("featuredLink", h.featuredLink),
    internetTitle: pick("internetTitle", h.internetTitle),
    internetIntro: pick("internetIntro", h.internetIntro),
    internetLink: pick("internetLink", h.internetLink),
    dealsTitle: pick("dealsTitle", h.dealsTitle),
    dealsLink: pick("dealsLink", h.dealsLink),
    whyTitle: pick("whyTitle", h.whyTitle),
    why: h.why.map((w, i) => ({
      title: pick(`why${i + 1}Title`, w.title),
      body: pick(`why${i + 1}Body`, w.body),
    })),
    visitTitle: pick("visitTitle", h.visitTitle),
    visitLink: pick("visitLink", h.visitLink),
  }
}
