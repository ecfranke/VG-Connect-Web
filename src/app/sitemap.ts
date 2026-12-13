import type { MetadataRoute } from "next"

export default function sitemap(): MetadataRoute.Sitemap {
  const site = process.env.SITE_URL ?? "http://localhost:3000"
  const pages = ["", "/mobile", "/internet", "/deals", "/stores", "/contact"]
  return pages.flatMap((p) =>
    (["en", "zh"] as const).map((lang) => ({
      url: `${site}/${lang}${p}`,
      changeFrequency: "weekly" as const,
      alternates: { languages: { en: `${site}/en${p}`, "zh-CN": `${site}/zh${p}` } },
    }))
  )
}
