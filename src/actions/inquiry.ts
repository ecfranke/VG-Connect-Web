"use server"

import { headers } from "next/headers"
import { z } from "zod"

import { checkFormToken, clientIp, rateLimit } from "@/lib/security"

export type InquiryState =
  | { status: "idle" }
  | {
      status: "error"
      error: "rate" | "generic" | "fields"
      fields?: string[]
      /** What the person typed, so the form can be refilled (React resets it) */
      values?: Record<string, string>
    }
  | { status: "success"; reference: string }

const Schema = z
  .object({
    type: z.enum(["MOBILE", "INTERNET", "GENERAL"]),
    planId: z
      .string()
      .uuid()
      .optional()
      .or(z.literal("").transform(() => undefined)),
    dealTitle: z.string().max(140).optional(),
    name: z.string().trim().min(1).max(100),
    phone: z
      .string()
      .trim()
      .max(30)
      .transform((s) => s.replace(/[^\d+]/g, ""))
      .refine((s) => /^\+?1?\d{10}$/.test(s)),
    email: z
      .string()
      .trim()
      .max(254)
      .refine((s) => s === "" || z.string().email().safeParse(s).success),
    postalCode: z
      .string()
      .trim()
      .max(10)
      .refine((s) => s === "" || /^[A-Za-z]\d[A-Za-z]\s?\d[A-Za-z]\d$/.test(s)),
    preferredContact: z.enum(["phone", "text", "email"]),
    preferredLanguage: z.enum(["en", "zh"]),
    bestTime: z.enum(["any", "morning", "afternoon", "evening"]),
    message: z.string().trim().max(1000),
    consent: z.literal("on"),
  })
  .refine((v) => v.preferredContact !== "email" || v.email !== "", { path: ["email"] })

export async function submitInquiry(prev: InquiryState, form: FormData): Promise<InquiryState> {
  const result = await handle(form)
  if (result.status !== "error") return result
  const keep = ["name", "phone", "email", "postalCode", "preferredContact", "bestTime", "message", "consent"]
  const values = Object.fromEntries(
    keep.map((k) => [k, typeof form.get(k) === "string" ? String(form.get(k)).slice(0, 1000) : ""])
  )
  void prev
  return { ...result, values }
}

async function handle(form: FormData): Promise<InquiryState> {
  // 1. Honeypot: real people never see or fill this field
  if (String(form.get("company") ?? "") !== "") {
    return { status: "success", reference: "VG-OK" } // look normal to the bot, store nothing
  }

  // 2. Signed timing token
  const token = checkFormToken(form.get("t"))
  if (token === "bad") return { status: "error", error: "generic" }
  if (token === "fast") return { status: "error", error: "rate" }

  // 3. A generous cap on attempts of any kind, so the form can't be hammered
  const ip = await clientIp()
  if (!rateLimit(`try:${ip}`, 30, 10 * 60_000)) return { status: "error", error: "rate" }

  // 4. Validate first — a typo must not use up one of the customer's 3 sends
  const raw = Object.fromEntries(
    [
      "type",
      "planId",
      "dealTitle",
      "name",
      "phone",
      "email",
      "postalCode",
      "preferredContact",
      "preferredLanguage",
      "bestTime",
      "message",
      "consent",
    ].map((k) => [k, typeof form.get(k) === "string" ? form.get(k) : undefined])
  )
  const parsed = Schema.safeParse({ email: "", postalCode: "", message: "", ...raw })
  if (!parsed.success) {
    return {
      status: "error",
      error: "fields",
      fields: [...new Set(parsed.error.issues.map((i) => String(i.path[0])))],
    }
  }
  const v = parsed.data
  // 5. Rate limit real submissions per IP (3 per 10 min, 10 per day) and overall
  if (
    !rateLimit(`ip10:${ip}`, 3, 10 * 60_000) ||
    !rateLimit(`ipday:${ip}`, 10, 24 * 60 * 60_000) ||
    !rateLimit("global", 60, 10 * 60_000)
  ) {
    return { status: "error", error: "rate" }
  }


  const times = { any: null, morning: "Morning", afternoon: "Afternoon", evening: "Evening" }
  const message = [v.dealTitle ? `[Deal] ${v.dealTitle}` : "", v.message].filter(Boolean).join("\n\n")

  // 6. Forward to the admin over the private, key-authenticated API
  try {
    const res = await fetch(`${process.env.ADMIN_API_URL!.replace(/\/$/, "")}/api/v1/inquiries`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.INTERNAL_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        type: v.type,
        planId: v.type === "GENERAL" ? null : (v.planId ?? null),
        name: v.name,
        phone: v.phone,
        email: v.email || null,
        postalCode: v.postalCode || null,
        preferredContact: v.preferredContact,
        preferredLanguage: v.preferredLanguage,
        bestTime: times[v.bestTime],
        message: message || null,
        consent: true,
        clientIp: ip,
        userAgent: (await headers()).get("user-agent")?.slice(0, 300) ?? null,
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    })
    if (res.status === 429) return { status: "error", error: "rate" }
    if (res.status === 422) {
      const body = await res.json().catch(() => ({}))
      return { status: "error", error: "fields", fields: body.fields ?? [] }
    }
    if (!res.ok) throw new Error(`admin ${res.status}`)
    const { reference } = (await res.json()) as { reference: string }
    return { status: "success", reference }
  } catch (e) {
    console.error("Inquiry forward failed:", e)
    return { status: "error", error: "generic" }
  }
}
