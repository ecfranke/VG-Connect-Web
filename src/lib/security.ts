import "server-only"

import { createHmac, timingSafeEqual } from "node:crypto"
import { headers } from "next/headers"

/* ── Signed form timestamp ────────────────────────────────────────────────
   The form carries "<issuedAt>.<hmac>". Bots that post instantly, replay old
   tokens, or forge one are rejected. */

const MIN_FILL_MS = 2500
const MAX_AGE_MS = 2 * 60 * 60 * 1000

function secret() {
  return process.env.INTERNAL_API_KEY ?? ""
}

function sign(value: string) {
  return createHmac("sha256", `form:${secret()}`).update(value).digest("base64url")
}

export function issueFormToken() {
  const t = Date.now().toString()
  return `${t}.${sign(t)}`
}

export function checkFormToken(token: unknown): "ok" | "fast" | "bad" {
  if (typeof token !== "string") return "bad"
  const [t, mac] = token.split(".")
  if (!t || !mac) return "bad"
  const expected = Buffer.from(sign(t))
  const given = Buffer.from(mac)
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return "bad"
  const age = Date.now() - Number(t)
  if (!Number.isFinite(age) || age > MAX_AGE_MS) return "bad"
  if (age < MIN_FILL_MS) return "fast"
  return "ok"
}

/* ── Client IP ────────────────────────────────────────────────────────────
   Behind your own proxy (TRUST_PROXY=true) we read the header it sets.
   Without one, Next.js fills X-Forwarded-For from the connection; a client
   could fake it, so treat it as best-effort — the global limits below and the
   admin's database limit still cap total volume. */

export async function clientIp() {
  const h = await headers()
  const xff = h.get("x-forwarded-for")?.split(",").map((s) => s.trim()).filter(Boolean) ?? []
  if (process.env.TRUST_PROXY === "true") {
    return h.get("cf-connecting-ip") ?? h.get("x-real-ip") ?? xff[0] ?? "unknown"
  }
  return xff[0] ?? "unknown"
}

/* ── In-memory sliding-window rate limit ──────────────────────────────────
   Fine for a single server. The admin enforces a second, database-backed
   limit, so running several web instances is still safe. */

const hits = new Map<string, number[]>()

export function rateLimit(key: string, limit: number, windowMs: number) {
  const now = Date.now()
  const list = (hits.get(key) ?? []).filter((t) => now - t < windowMs)
  if (list.length >= limit) {
    hits.set(key, list)
    return false
  }
  list.push(now)
  hits.set(key, list)
  // Keep memory bounded
  if (hits.size > 5000) {
    for (const [k, v] of hits) if (!v.some((t) => now - t < windowMs)) hits.delete(k)
  }
  return true
}
