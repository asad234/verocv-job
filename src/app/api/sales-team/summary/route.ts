// ══════════════════════════════════════════════════════════════════════
// FILE LOCATION:  src/app/(frontend)/api/sales-team/summary/route.ts   (NEW)
// URL:            GET /api/sales-team/summary
// WHAT IT DOES:   Numbers for the sales-team Home page and sidebar badges.
//   → { newDemoBookings, newFeatureRequests, companies, upcomingInterviews }
// ══════════════════════════════════════════════════════════════════════

import { NextRequest, NextResponse } from 'next/server'
import { getPayload } from 'payload'
import config from '@payload-config'
import { requireSalesTeam } from '@/utils/server/salesTeam'

export async function GET(req: NextRequest) {
  try {
    const me = await requireSalesTeam(req)
    if (!me) return NextResponse.json({ message: 'Not authorized' }, { status: 403 })
    const payload = await getPayload({ config })
    const count = (collection: string, where: any) =>
      payload
        .count({ collection: collection as any, where, overrideAccess: true })
        .then((r: any) => r.totalDocs as number)
        .catch(() => 0)
    const [newDemoBookings, newFeatureRequests, companies, upcomingInterviews] = await Promise.all([
      count('demo-bookings', { status: { equals: 'new' } }),
      count('feature-requests', { status: { equals: 'new' } }),
      count('users', { roles: { equals: 'client-admin' } }),
      count('interviews', {
        and: [
          { manager: { equals: me.id } },
          { status: { equals: 'scheduled' } },
          { startAt: { greater_than_equal: new Date().toISOString() } },
        ],
      }),
    ])
    return NextResponse.json(
      { newDemoBookings, newFeatureRequests, companies, upcomingInterviews },
      { headers: { 'Cache-Control': 'private, no-store' } },
    )
  } catch (error) {
    console.error('❌ Failed to load sales summary:', error)
    return NextResponse.json({ message: 'Failed to load' }, { status: 500 })
  }
}
