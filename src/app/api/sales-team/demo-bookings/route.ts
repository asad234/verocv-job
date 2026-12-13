// ══════════════════════════════════════════════════════════════════════
// FILE LOCATION:  src/app/(frontend)/api/sales-team/demo-bookings/route.ts   (NEW)
// URL:            GET /api/sales-team/demo-bookings   (?status=new)
// WHAT IT DOES:   Sales team → Demo bookings: every "Book a demo" request, newest first.
// ══════════════════════════════════════════════════════════════════════

import { NextRequest, NextResponse } from 'next/server'
import { getPayload } from 'payload'
import config from '@payload-config'
import { requireSalesTeam } from '@/utils/server/salesTeam'
import { toDemoBookingDto } from '@/utils/server/salesDtos'

export async function GET(req: NextRequest) {
  try {
    if (!(await requireSalesTeam(req)))
      return NextResponse.json({ message: 'Not authorized' }, { status: 403 })
    const status = req.nextUrl.searchParams.get('status')
    const payload = await getPayload({ config })
    const { docs } = await payload.find({
      collection: 'demo-bookings',
      ...(status ? { where: { status: { equals: status } } } : {}),
      sort: '-createdAt',
      limit: 500,
      depth: 1,
      overrideAccess: true,
    })
    return NextResponse.json(
      { data: (docs as any[]).map(toDemoBookingDto) },
      { headers: { 'Cache-Control': 'private, no-store' } },
    )
  } catch (error) {
    console.error('❌ Failed to load demo bookings:', error)
    return NextResponse.json({ message: 'Failed to load demo bookings' }, { status: 500 })
  }
}
