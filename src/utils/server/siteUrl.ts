// ══════════════════════════════════════════════════════════════════════
// FILE LOCATION:  src/utils/server/siteUrl.ts   (NEW — server only)
// The site's PUBLIC address (https://www.verocv.se), for links in emails.
//
// Why: on AWS Amplify the Next.js server runs behind a proxy and sees itself as
// http://localhost:3000 — so req.nextUrl.origin gives "localhost" in production.
//
// Order:
//   1. SITE_URL, NEXT_PUBLIC_SERVER_URL, NEXTAUTH_URL (the first that's set and isn't localhost)
//   2. the address the visitor actually used (x-forwarded-host / host headers from the proxy)
//   3. req.nextUrl.origin (localhost is only accepted in development)
// ══════════════════════════════════════════════════════════════════════

import type { NextRequest } from 'next/server'

const isLocal = (url: string) => /^(https?:\/\/)?(localhost|127\.0\.0\.1|0\.0\.0\.0)(:\d+)?(\/|$)/i.test(url)
const isDev = process.env.NODE_ENV !== 'production'

/** "https://example.com" (no trailing slash) or null when the value isn't a usable URL. */
function originOf(value: string | undefined | null): string | null {
  if (!value) return null
  try {
    const u = new URL(value.includes('://') ? value : `https://${value}`)
    return u.origin
  } catch {
    return null
  }
}

export function publicSiteUrl(req: NextRequest): string {
  // 1. Configured addresses
  for (const v of [process.env.SITE_URL, process.env.NEXT_PUBLIC_SERVER_URL, process.env.NEXTAUTH_URL]) {
    const o = originOf(v)
    if (o && (isDev || !isLocal(o))) return o
  }
  // 2. The address the visitor used (set by Amplify / CloudFront / any proxy)
  const host = (req.headers.get('x-forwarded-host') || req.headers.get('host') || '').split(',')[0]?.trim()
  if (host && (isDev || !isLocal(host))) {
    const proto = (req.headers.get('x-forwarded-proto') || 'https').split(',')[0]?.trim() || 'https'
    const o = originOf(`${proto}://${host}`)
    if (o) return o
  }
  // 3. Last resort
  return req.nextUrl.origin
}

/** Login page link for welcome emails. An explicit *_LOGIN_URL always wins. */
export function loginPageUrl(req: NextRequest, ...explicit: (string | undefined)[]): string {
  for (const v of explicit) if (v && (isDev || !isLocal(v))) return v
  return `${publicSiteUrl(req)}/login`
}
