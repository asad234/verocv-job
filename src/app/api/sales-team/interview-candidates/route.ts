// ══════════════════════════════════════════════════════════════════════
// FILE LOCATION:  src/app/(frontend)/api/sales-team/interview-candidates/route.ts   (NEW)
// URL:            GET /api/sales-team/interview-candidates
// WHAT IT DOES:   The person picker in the interview booking form lists every company
//                 admin ("Anna Karlsson — Acme AB"), in the same shape as the manager's
//                 /api/company/managers/employees, so the booking page works unchanged.
// ══════════════════════════════════════════════════════════════════════

import { NextRequest, NextResponse } from 'next/server'
import { getPayload } from 'payload'
import config from '@payload-config'
import { relId, requireSalesTeam } from '@/utils/server/salesTeam'

export async function GET(req: NextRequest) {
  try {
    if (!(await requireSalesTeam(req)))
      return NextResponse.json({ message: 'Not authorized' }, { status: 403 })
    const payload = await getPayload({ config })
    const { docs: users } = await payload.find({
      collection: 'users',
      where: { roles: { equals: 'client-admin' } },
      pagination: false,
      depth: 0,
      overrideAccess: true,
    })
    const ids = (users as any[]).map((u) => u.id)
    const { docs: infos }: any = ids.length
      ? await payload.find({
          collection: 'business-admin-info',
          where: { user: { in: ids } },
          pagination: false,
          depth: 0,
          overrideAccess: true,
        })
      : { docs: [] }
    const infoBy = new Map((infos as any[]).map((i) => [String(relId(i.user)), i]))
    const data = (users as any[]).map((u) => {
      const i: any = infoBy.get(String(u.id))
      const name = [i?.firstName, i?.lastName].filter(Boolean).join(' ').trim() || u.name || u.email
      const company = i?.company?.companyName || ''
      return {
        employeeId: String(u.id),
        employeeName: company ? `${name} — ${company}` : name,
        employeeEmail: u.email || '',
        jobTitle: i?.jobTitle || '',
      }
    })
    return NextResponse.json({ data }, { headers: { 'Cache-Control': 'private, no-store' } })
  } catch (error) {
    console.error('❌ Failed to load interview candidates:', error)
    return NextResponse.json({ message: 'Failed to load companies' }, { status: 500 })
  }
}
