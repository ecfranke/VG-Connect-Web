import { createHash, timingSafeEqual } from "node:crypto"
import { revalidateTag } from "next/cache"
import { NextResponse } from "next/server"

// Called by the admin right after you save a change, so the site updates
// immediately instead of waiting for the 60-second cache to expire.
export async function POST(req: Request) {
  const expected = process.env.INTERNAL_API_KEY ?? ""
  const header = req.headers.get("authorization") ?? ""
  const provided = header.startsWith("Bearer ") ? header.slice(7) : ""
  const a = createHash("sha256").update(provided).digest()
  const b = createHash("sha256").update(expected).digest()
  if (expected.length < 32 || !timingSafeEqual(a, b)) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 })
  }
  revalidateTag("catalog")
  return NextResponse.json({ ok: true })
}
