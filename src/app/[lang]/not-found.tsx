"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"

import { getDictionary } from "@/lib/dictionary"

export default function NotFound() {
  const locale = usePathname().startsWith("/zh") ? "zh" : "en"
  const d = getDictionary(locale)
  return (
    <section className="grid min-h-[60vh] place-items-center px-[22px] py-24 text-center">
      <div>
        <h1 className="type-headline tracking-display">{d.notFound.title}</h1>
        <p className="type-intro mt-3 text-[var(--text-2)]">{d.notFound.body}</p>
        <Link href={`/${locale}`} className="btn btn-primary mt-8">
          {d.notFound.home}
        </Link>
      </div>
    </section>
  )
}
