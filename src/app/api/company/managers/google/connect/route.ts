// ══════════════════════════════════════════════════════════════════════
// FILE LOCATION:  src/app/(frontend)/api/company/managers/google/connect/route.ts
// URL:            GET /api/company/managers/google/connect?returnTo=/dashboard/...
// WHAT IT DOES:   Starts "Connect Google Calendar": redirects the manager (or business
//                 admin / sales-team member) to Google's consent screen.
//                 Google sends them back to …/google/callback.
// FIXED: sends people back to the real domain (not localhost) + accepts the sales team.
// ══════════════════════════════════════════════════════════════════════

import { NextRequest, NextResponse } from 'next/server'
import { resolveManagerContext } from '@/utils/server/managerDelegation'
import { buildAuthUrl, googleConfig, safeReturnTo, signState } from '@/utils/server/googleCalendar'
import { publicSiteUrl } from '@/utils/server/siteUrl'
import { requireSalesTeam } from '@/utils/server/salesTeam'

// The site's real address (https://www.verocv.se) — on Amplify req.nextUrl.origin is
// http://localhost:3000, which sent people to "localhost" after connecting.
function back(req: NextRequest, returnTo: string, result: string) {
  const url = new URL(returnTo, publicSiteUrl(req))
  url.searchParams.set('google', result)
  return NextResponse.redirect(url)
}

export async function GET(req: NextRequest) {
  const returnTo = safeReturnTo(req.nextUrl.searchParams.get('returnTo'))
  // Never connect the substitute's own Google account onto the absent manager.
  const ctx = await resolveManagerContext(req)
  if (ctx?.actingAs) return back(req, returnTo, 'not_authorized')
  // Managers / business admins, else a sales-team member (their own calendar).
  const managerId = ctx?.managerId ?? (await requireSalesTeam(req))?.id ?? null
  if (managerId == null) return back(req, returnTo, 'not_authorized')
  if (!googleConfig().configured) return back(req, returnTo, 'not_configured')

  return NextResponse.redirect(buildAuthUrl(signState({ uid: managerId, returnTo })))
}
