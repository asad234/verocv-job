// ══════════════════════════════════════════════════════════════════════
// FILE LOCATION:  src/app/(frontend)/api/sales-team/feature-requests/[id]/route.ts   (NEW)
// URL:            PATCH /api/sales-team/feature-requests/:id
//                 body: { status?, priority?, internalNotes?, assignToMe? }
// WHAT IT DOES:   Review a feature request (status, priority, internal notes, who owns it).
// ══════════════════════════════════════════════════════════════════════

import { NextRequest, NextResponse } from 'next/server'
import { getPayload } from 'payload'
import config from '@payload-config'
import { requireSalesTeam } from '@/utils/server/salesTeam'
import { toFeatureRequestDto } from '@/utils/server/salesDtos'

const STATUSES = ['new', 'reviewing', 'planned', 'in_progress', 'done', 'declined']
const PRIORITIES = ['low', 'normal', 'high']

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const me = await requireSalesTeam(req)
    if (!me) return NextResponse.json({ message: 'Not authorized' }, { status: 403 })
    const { id } = await params
    const body = (await req.json().catch(() => null)) as Record<string, unknown> | null
    if (!body) return NextResponse.json({ message: 'Invalid request' }, { status: 400 })

    const data: Record<string, unknown> = {}
    if (body.status !== undefined) {
      if (typeof body.status !== 'string' || !STATUSES.includes(body.status))
        return NextResponse.json({ message: 'Invalid status' }, { status: 400 })
      data.status = body.status
    }
    if (body.priority !== undefined) {
      if (typeof body.priority !== 'string' || !PRIORITIES.includes(body.priority))
        return NextResponse.json({ message: 'Invalid priority' }, { status: 400 })
      data.priority = body.priority
    }
    if (body.internalNotes !== undefined)
      data.internalNotes =
        typeof body.internalNotes === 'string' ? body.internalNotes.slice(0, 5000) : ''
    if (body.assignToMe === true) data.assignedTo = me.id
    if (body.assignToMe === false) data.assignedTo = null

    const payload = await getPayload({ config })
    const doc = await payload.update({
      collection: 'feature-requests',
      id,
      data: data as any,
      depth: 1,
      overrideAccess: true,
    })
    return NextResponse.json({ data: toFeatureRequestDto(doc) })
  } catch (error) {
    console.error('❌ Failed to update feature request:', error)
    return NextResponse.json({ message: 'Failed to save' }, { status: 500 })
  }
}
