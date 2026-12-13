// ══════════════════════════════════════════════════════════════════════
// FILE LOCATION:  src/app/(frontend)/api/sales-team/demo-bookings/[id]/route.ts   (NEW)
// URL:            PATCH /api/sales-team/demo-bookings/:id   body: { status?, notes? }
// WHAT IT DOES:   Review a demo booking: change its status, save internal notes.
//                 The person who changes it is saved as "handled by".
// ══════════════════════════════════════════════════════════════════════

import { NextRequest, NextResponse } from 'next/server'
import { getPayload } from 'payload'
import config from '@payload-config'
import { requireSalesTeam } from '@/utils/server/salesTeam'
import { toDemoBookingDto } from '@/utils/server/salesDtos'

const STATUSES = ['new', 'contacted', 'meeting_booked', 'won', 'lost']

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const me = await requireSalesTeam(req)
    if (!me) return NextResponse.json({ message: 'Not authorized' }, { status: 403 })
    const { id } = await params
    const body = (await req.json().catch(() => null)) as Record<string, unknown> | null
    if (!body) return NextResponse.json({ message: 'Invalid request' }, { status: 400 })

    const data: Record<string, unknown> = { handledBy: me.id }
    if (body.status !== undefined) {
      if (typeof body.status !== 'string' || !STATUSES.includes(body.status))
        return NextResponse.json({ message: 'Invalid status' }, { status: 400 })
      data.status = body.status
    }
    if (body.notes !== undefined)
      data.notes = typeof body.notes === 'string' ? body.notes.slice(0, 5000) : ''

    const payload = await getPayload({ config })
    const doc = await payload.update({
      collection: 'demo-bookings',
      id,
      data: data as any,
      depth: 1,
      overrideAccess: true,
    })
    return NextResponse.json({ data: toDemoBookingDto(doc) })
  } catch (error) {
    console.error('❌ Failed to update demo booking:', error)
    return NextResponse.json({ message: 'Failed to save' }, { status: 500 })
  }
}
