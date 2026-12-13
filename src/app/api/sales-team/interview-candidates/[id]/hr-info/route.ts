// ══════════════════════════════════════════════════════════════════════
// FILE LOCATION:  src/app/(frontend)/api/sales-team/interview-candidates/[id]/hr-info/route.ts   (NEW)
// URL:            GET /api/sales-team/interview-candidates/:id/hr-info
// WHAT IT DOES:   Pre-fills the interview booking (name, phone, title) for a company admin —
//                 same shape as the manager's /employees/:id/hr-info.
// ══════════════════════════════════════════════════════════════════════

import { NextRequest, NextResponse } from 'next/server'
import { getPayload } from 'payload'
import config from '@payload-config'
import { requireSalesTeam } from '@/utils/server/salesTeam'

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    if (!(await requireSalesTeam(req)))
      return NextResponse.json({ message: 'Not authorized' }, { status: 403 })
    const { id } = await params
    const payload = await getPayload({ config })
    const user: any = await payload.findByID({
      collection: 'users',
      id,
      depth: 0,
      overrideAccess: true,
      disableErrors: true,
    })
    if (!user || user.roles !== 'client-admin')
      return NextResponse.json({ message: 'Not found' }, { status: 404 })
    const { docs } = await payload.find({
      collection: 'business-admin-info',
      where: { user: { equals: user.id } },
      limit: 1,
      depth: 0,
      overrideAccess: true,
    })
    const i: any = docs[0]
    const [first, ...rest] = String(user.name || '')
      .trim()
      .split(/\s+/)
    return NextResponse.json(
      {
        personalInformation: {
          firstName: i?.firstName || first || '',
          lastName: i?.lastName || rest.join(' '),
          homeAddress: i?.company?.companyAddress || '',
          title: i?.jobTitle || '',
          phone: i?.phone || i?.company?.companyPhone || '',
        },
        employmentDetails: { officeLocation: i?.company?.companyAddress || '' },
        hrInfo: { employmentInfo: { jobTitle: i?.jobTitle || '' } },
      },
      { headers: { 'Cache-Control': 'private, no-store' } },
    )
  } catch (error) {
    console.error('❌ Failed to load company admin details:', error)
    return NextResponse.json({ message: 'Failed to load details' }, { status: 500 })
  }
}
