import "server-only"

import { createHmac, randomUUID, timingSafeEqual } from "node:crypto"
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
   Next.js keeps any X-Forwarded-For a visitor sends, so which header to trust
   depends on what sits in front of this site (TRUST_PROXY):

   "true"        宝塔 / Nginx reverse proxy → use the LAST X-Forwarded-For entry
                 (the one your proxy added; earlier entries can be faked)
   "cloudflare"  Cloudflare Tunnel / proxy → use CF-Connecting-IP
                 (only safe if the site is reachable ONLY through Cloudflare)
   anything else no proxy → best effort; a visitor could fake it, but the
                 global limits here and the admin's database limit still apply */

export async function clientIp() {
  const h = await headers()
  const chain =
    h
      .get("x-forwarded-for")
      ?.split(",")
      .map((s) => s.trim())
      .filter(Boolean) ?? []
  const mode = process.env.TRUST_PROXY
  if (mode === "cloudflare") return h.get("cf-connecting-ip") ?? "unknown"
  if (mode === "true") return chain.at(-1) ?? "unknown"
  return chain[0] ?? "unknown"
}

/* ── Sliding-window rate limit ─────────────────────────────────────────────
   With several workers (WORKERS in .env), the counts live in the main
   process (scripts/next.mjs), so a limit is shared by every worker. With one
   process they're kept here. The admin enforces a second, database-backed
   limit as well. */

const hits = new Map<string, number[]>()

function localLimit(key: string, limit: number, windowMs: number) {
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

type LimitReply = { type: "vg:rate-limit"; id: string; ok: boolean }
const waiting = new Map<string, (ok: boolean) => void>()
let listening = false

/** true = allowed (and counted), false = over the limit */
export function rateLimit(key: string, limit: number, windowMs: number): Promise<boolean> {
  if (process.env.VG_WORKER !== "1" || typeof process.send !== "function")
    return Promise.resolve(localLimit(key, limit, windowMs))
  if (!listening) {
    listening = true
    process.on("message", (msg: LimitReply) => {
      if (msg?.type !== "vg:rate-limit") return
      waiting.get(msg.id)?.(msg.ok)
      waiting.delete(msg.id)
    })
  }
  const id = randomUUID()
  return new Promise((resolve) => {
    // If the main process doesn't answer, fall back to this worker's count
    const timer = setTimeout(() => {
      waiting.delete(id)
      resolve(localLimit(key, limit, windowMs))
    }, 2000)
    waiting.set(id, (ok) => {
      clearTimeout(timer)
      resolve(ok)
    })
    process.send!({ type: "vg:rate-limit", id, key, limit, windowMs })
  })
}
