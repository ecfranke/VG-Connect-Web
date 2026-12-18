import { fileURLToPath } from "node:url"

/** @type {import('next').NextConfig} */

const isDev = process.env.NODE_ENV === "development"

// Our public domain (from SITE_URL in .env). Server Actions (the inquiry form)
// compare the browser's Origin with the Host header; if 宝塔 forwards
// Host: localhost, this tells Next.js the real domain is allowed.
let siteHost = ""
try {
  siteHost = process.env.SITE_URL ? new URL(process.env.SITE_URL).host : ""
} catch {
  siteHost = ""
}

const securityHeaders = [
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
  },
  {
    key: "Strict-Transport-Security",
    value: "max-age=63072000; includeSubDomains; preload",
  },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  {
    key: "Content-Security-Policy",
    value: [
      "default-src 'self'",
      // Next.js needs inline scripts for hydration; no third-party scripts are loaded
      `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data: https:",
      "font-src 'self'",
      `connect-src 'self'${isDev ? " ws:" : ""}`,
      "frame-ancestors 'none'",
      "form-action 'self'",
      "base-uri 'self'",
      "object-src 'none'",
      "upgrade-insecure-requests",
    ].join("; "),
  },
]

const nextConfig = {
  poweredByHeader: false,
  // Several workers (WORKERS in .env) share one cache on disk, so changing the
  // catalog in the admin refreshes every worker, not just one. See
  // cache-handler.mjs. No in-memory copy per worker.
  ...(isDev
    ? {}
    : {
        cacheHandler: fileURLToPath(new URL("./cache-handler.mjs", import.meta.url)),
        cacheMaxMemorySize: 0,
      }),
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }]
  },
  experimental: {
    serverActions: {
      // Reject oversized form posts early
      bodySizeLimit: "16kb",
      allowedOrigins: siteHost ? [siteHost] : [],
    },
  },
}

export default nextConfig
