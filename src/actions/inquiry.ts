"use server"

import { headers } from "next/headers"
import { z } from "zod"

import { getCatalog } from "@/lib/catalog"
import { fullName } from "@/lib/person-name"
import { checkFormToken, clientIp, rateLimit } from "@/lib/security"
import { CURRENT_CARRIER_VALUES } from "@/lib/current-carriers"

export type InquiryState =
  | { status: "idle" }
  | {
      status: "error"
      error: "rate" | "generic" | "fields" | "linkExpired"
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
    firstName: z.string().trim().min(1).max(50),
    lastName: z.string().trim().min(1).max(50),
    customerType: z.enum(["PERSONAL", "BUSINESS"]).default("PERSONAL"),
    companyName: z.string().trim().max(120).optional(),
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
  .refine((v) => v.customerType !== "BUSINESS" || (v.companyName ?? "").length >= 2, { path: ["companyName"] })

/* ── Plan inquiries: prepaid = contact + address; postpaid = + birth date + ID ── */

const PROVINCES = ["AB", "BC", "MB", "NB", "NL", "NS", "NT", "NU", "ON", "PE", "QC", "SK", "YT"] as const
const ID_TYPES = ["DRIVERS_LICENCE", "PROVINCIAL_PHOTO_ID", "PR_CARD", "CANADIAN_PASSPORT"] as const

/** Today in Toronto, YYYY-MM-DD */
function today() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Toronto", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date())
}
/** A real calendar date (rejects 2026-02-31) */
function realDate(s: string) {
  const [y, m, d] = s.split("-").map(Number)
  const t = new Date(Date.UTC(y, m - 1, d))
  return t.getUTCFullYear() === y && t.getUTCMonth() === m - 1 && t.getUTCDate() === d
}
const isoDate = z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/).refine(realDate)
/** Not expired, and not absurdly far ahead (catches a mistyped year) */
const notExpired = isoDate.refine((s) => s >= today() && s <= `${Number(today().slice(0, 4)) + 30}${today().slice(4)}`)
const docNumber = z
  .string()
  .trim()
  .max(30)
  .transform((s) => s.toUpperCase().replace(/\s+/g, " "))
  .refine((s) => /^[A-Z0-9][A-Z0-9 -]{3,29}$/.test(s))

function luhnOk(d: string) {
  let sum = 0
  for (let i = 0; i < d.length; i++) {
    let n = Number(d[d.length - 1 - i])
    if (i % 2 === 1) {
      n *= 2
      if (n > 9) n -= 9
    }
    sum += n
  }
  return sum % 10 === 0
}

const AddressSchema = z.object({
  email: z.string().trim().max(254).email(),
  addressLine: z.string().trim().min(3).max(120),
  addressUnit: z.string().trim().max(20),
  city: z.string().trim().min(2).max(60),
  province: z.enum(PROVINCES),
  postalCode: z.string().trim().regex(/^[A-Za-z]\d[A-Za-z]\s?\d[A-Za-z]\d$/),
})

const PostpaidSchema = z.object({
  birthDate: isoDate.refine((s) => s < today() && s > `${Number(today().slice(0, 4)) - 120}${today().slice(4)}`),
  idOption: z.enum(["DOMESTIC", "FOREIGN"]),
})

/** IDs issued by a province: we also ask which one */
const PROVINCIAL_IDS = new Set(["DRIVERS_LICENCE", "PROVINCIAL_PHOTO_ID"])

const DomesticSchema = z.object({
  idType: z.enum(ID_TYPES),
  idRegion: z.enum(PROVINCES).or(z.literal("")),
  idNumber: docNumber,
  idExpiry: notExpired,
  cardNumber: z
    .string()
    .max(30)
    .transform((s) => s.replace(/[\s-]/g, ""))
    .refine((s) => /^\d{13,19}$/.test(s) && luhnOk(s)),
  cardExpiry: z
    .string()
    .trim()
    .regex(/^(0?[1-9]|1[0-2])\s*\/\s*(\d{2}|\d{4})$/)
    .refine((s) => {
      const [m, y] = s.split("/").map((x) => x.trim())
      const year = y.length === 2 ? `20${y}` : y
      return `${year}-${m.padStart(2, "0")}` >= today().slice(0, 7)
    }),
})

const ForeignSchema = z.object({
  passportNumber: docNumber,
  passportExpiry: notExpired,
  nationality: z.string().trim().min(2).max(56),
  visaNumber: docNumber,
  visaExpiry: notExpired,
})

const digitsOnly = (s: string) => s.replace(/[\s-]/g, "")

/** One schema per choice, so errors point at the right field */
const LINE_SCHEMAS = {
  PHYSICAL: z.object({
    simType: z.literal("PHYSICAL"),
    iccid: z.string().max(30).transform(digitsOnly).refine((s) => s === "" || /^89\d{17,18}$/.test(s)),
  }),
  ESIM: z.object({
    simType: z.literal("ESIM"),
    eid: z.string().max(40).transform(digitsOnly).refine((s) => /^89\d{30}$/.test(s)),
    imei: z.string().max(20).transform(digitsOnly).refine((s) => /^\d{15}$/.test(s) && luhnOk(s)),
  }),
  PORT: z.object({
    portNumber: z.string().trim().max(30).transform((s) => s.replace(/[^\d+]/g, "")).refine((s) => /^\+?1?\d{10}$/.test(s)),
    currentCarrier: z.string().trim().min(2).max(60),
    accountNumber: z.string().trim().max(30).transform((s) => s.toUpperCase().replace(/\s+/g, "")).refine((s) => /^[A-Z0-9-]{4,30}$/.test(s)),
  }),
}

/** Hidden anti-bot field. A made-up name, so browsers don't autofill it */
const TRAP_FIELD = "vg_hp_7f3"

/** Fields whose values are never sent back to the browser after an error */
const NEVER_ECHO = new Set(["cardNumber", "accountNumber"])

export async function submitInquiry(prev: InquiryState, form: FormData): Promise<InquiryState> {
  const result = await handle(form)
  if (result.status !== "error") return result
  const keep = [
    "firstName", "lastName", "customerType", "companyName", "phone", "email", "postalCode", "preferredContact", "bestTime", "message", "consent",
    "addressLine", "addressUnit", "city", "province", "birthDate", "idOption", "idType", "idRegion", "idNumber",
    "idExpiry", "cardExpiry", "passportNumber", "passportExpiry", "nationality", "visaNumber", "visaExpiry",
    "lineOption", "simType", "iccid", "eid", "imei", "portNumber", "carrierChoice", "carrierOther",
    "orderConfirmed", "termsAccepted",
  ].filter((k) => !NEVER_ECHO.has(k))
  const values = Object.fromEntries(
    keep.map((k) => [k, typeof form.get(k) === "string" ? String(form.get(k)).slice(0, 1000) : ""])
  )
  void prev
  return { ...result, values }
}

async function handle(form: FormData): Promise<InquiryState> {
  // 1. Honeypot: people never see this field, but a browser's autofill or a
  //    password manager might still fill it. So nothing is thrown away: the
  //    inquiry goes through as usual and the admin files it under Spam.
  const suspectedBot = String(form.get(TRAP_FIELD) ?? "") !== ""
  if (suspectedBot) console.warn("Inquiry: hidden anti-bot field was filled in; filing as spam")

  // 2. Signed timing token
  const token = checkFormToken(form.get("t"))
  if (token === "bad") return { status: "error", error: "generic" }
  if (token === "fast") return { status: "error", error: "rate" }

  // 3. A generous cap on attempts of any kind, so the form can't be hammered
  const ip = await clientIp()
  if (!(await rateLimit(`try:${ip}`, 30, 10 * 60_000))) return { status: "error", error: "rate" }

  // 4. Validate first — a typo must not use up one of the customer's 3 sends
  const raw = Object.fromEntries(
    [
      "type",
      "planId",
      "dealTitle",
      "firstName",
      "lastName",
      "customerType",
      "companyName",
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

  // What this plan needs, from the published catalog (not from the browser)
  let billing: "PREPAID" | "POSTPAID" | null = null
  if (v.planId && v.type !== "GENERAL") {
    const catalog = await getCatalog()
    const plan =
      v.type === "MOBILE"
        ? catalog.mobilePlans.find((p) => p.id === v.planId)
        : catalog.internetPlans.find((p) => p.id === v.planId)
    billing = plan?.billing ?? null
  }
  const field = (k: string) => (typeof form.get(k) === "string" ? String(form.get(k)) : "")
  const bad = new Set<string>()
  const check = <T extends z.ZodTypeAny>(schema: T, keys: string[]): z.infer<T> | null => {
    const r = schema.safeParse(Object.fromEntries(keys.map((k) => [k, field(k)])))
    if (r.success) return r.data
    for (const i of r.error.issues) bad.add(String(i.path[0]))
    return null
  }
  let extra: Record<string, string | null> = {}
  if (billing) {
    const a = check(AddressSchema, ["email", "addressLine", "addressUnit", "city", "province", "postalCode"])
    if (a) extra = { ...extra, addressLine: a.addressLine, addressUnit: a.addressUnit || null, city: a.city, province: a.province }
  }
  if (billing && v.type === "MOBILE") {
    // "Other" carrier: use the name they typed
    const choice = field("carrierChoice")
    const currentCarrier = choice === "OTHER" ? field("carrierOther") : CURRENT_CARRIER_VALUES.has(choice) ? choice : ""
    const lineOption = field("lineOption") === "PORT" ? "PORT" : "NEW"
    // Every mobile line needs a SIM: physical (ICCID optional) or eSIM (EID + IMEI)
    const sim =
      field("simType") === "ESIM"
        ? LINE_SCHEMAS.ESIM.safeParse({ simType: "ESIM", eid: field("eid"), imei: field("imei") })
        : LINE_SCHEMAS.PHYSICAL.safeParse({ simType: "PHYSICAL", iccid: field("iccid") })
    // Keeping a number: also the number, current carrier and account number
    const port =
      lineOption === "PORT"
        ? LINE_SCHEMAS.PORT.safeParse({ portNumber: field("portNumber"), currentCarrier, accountNumber: field("accountNumber") })
        : null
    if (sim.success && (!port || port.success)) {
      extra = {
        ...extra,
        lineOption,
        ...sim.data,
        ...("iccid" in sim.data ? { iccid: sim.data.iccid || null } : {}),
        ...(port?.success ? port.data : {}),
      }
    } else {
      for (const i of [...(sim.error?.issues ?? []), ...(port?.error?.issues ?? [])]) {
        const k = String(i.path[0])
        bad.add(k === "currentCarrier" ? (choice === "OTHER" ? "carrierOther" : "carrierChoice") : k)
      }
    }
  }
  if (billing === "POSTPAID") {
    const p = check(PostpaidSchema, ["birthDate", "idOption"])
    if (p) extra = { ...extra, birthDate: p.birthDate, idOption: p.idOption }
    if (p?.idOption === "DOMESTIC") {
      const d = check(DomesticSchema, ["idType", "idRegion", "idNumber", "idExpiry", "cardNumber", "cardExpiry"])
      if (d && PROVINCIAL_IDS.has(d.idType) && !d.idRegion) bad.add("idRegion")
      else if (d) extra = { ...extra, ...d, idRegion: PROVINCIAL_IDS.has(d.idType) ? d.idRegion : null }
    } else if (p?.idOption === "FOREIGN") {
      const f = check(ForeignSchema, ["passportNumber", "passportExpiry", "nationality", "visaNumber", "visaExpiry"])
      if (f) extra = { ...extra, ...f }
    }
  }
  // A link a staff member sent: the customer must confirm the order and
  // accept the terms. The admin checks the link itself (one use, 2 hours).
  const linkToken = /^[A-Za-z0-9_-]{32}$/.test(field("linkToken")) ? field("linkToken") : null
  if (linkToken) {
    if (field("orderConfirmed") !== "on") bad.add("orderConfirmed")
    if (field("termsAccepted") !== "on") bad.add("termsAccepted")
  }
  if (bad.size > 0) return { status: "error", error: "fields", fields: [...bad] }
  // 5. Rate limit real submissions per IP (3 per 10 min, 10 per day) and overall.
  //    A staff link is its own permission (the admin rejects a bad one).
  if (
    !linkToken &&
    (!(await rateLimit(`ip10:${ip}`, 3, 10 * 60_000)) ||
    !(await rateLimit(`ipday:${ip}`, 10, 24 * 60 * 60_000)) ||
    !(await rateLimit("global", 60, 10 * 60_000)))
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
        firstName: v.firstName,
        lastName: v.lastName,
        // Combined, for an admin still on the previous version during an update
        name: fullName(v.firstName, v.lastName),
        customerType: v.customerType,
        companyName: v.customerType === "BUSINESS" ? v.companyName : null,
        suspectedBot,
        phone: v.phone,
        email: v.email || null,
        postalCode: v.postalCode || null,
        preferredContact: v.preferredContact,
        preferredLanguage: v.preferredLanguage,
        bestTime: times[v.bestTime],
        message: message || null,
        consent: true,
        ...extra,
        ...(linkToken ? { linkToken, orderConfirmed: true, termsAccepted: true } : {}),
        clientIp: ip,
        userAgent: (await headers()).get("user-agent")?.slice(0, 300) ?? null,
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    })
    if (res.status === 429) return { status: "error", error: "rate" }
    if (res.status === 410) return { status: "error", error: "linkExpired" }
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
