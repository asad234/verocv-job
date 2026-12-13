// ══════════════════════════════════════════════════════════════════════
// FILE LOCATION:  src/app/(frontend)/api/sales-team/companies/route.ts   (NEW)
// URL:            GET /api/sales-team/companies
// WHAT IT DOES:   Sales team → Customers: every company on VeroCV = every company admin
//                 (role "client-admin") with the company details + logo from their
//                 settings (business-admin-info), the admin/CEO's details and photo,
//                 their managers and how many employees are connected.
//   → { data: [{ adminId, company{…, logo}, admin{…, photo}, stats{managers, employees},
//                managers[{ id, name, email, jobTitle }], createdAt }] }
// ══════════════════════════════════════════════════════════════════════

import { NextRequest, NextResponse } from 'next/server'
import { getPayload } from 'payload'
import config from '@payload-config'
import { companyCard, relId, requireSalesTeam } from '@/utils/server/salesTeam'

export async function GET(req: NextRequest) {
  try {
    if (!(await requireSalesTeam(req)))
      return NextResponse.json({ message: 'Not authorized' }, { status: 403 })
    const payload = await getPayload({ config })

    const { docs: admins } = await payload.find({
      collection: 'users',
      where: { roles: { equals: 'client-admin' } },
      sort: '-createdAt',
      pagination: false,
      depth: 0,
      overrideAccess: true,
    })
    const adminIds = (admins as any[]).map((a) => a.id)
    if (!adminIds.length)
      return NextResponse.json({ data: [] }, { headers: { 'Cache-Control': 'private, no-store' } })

    const [infosRes, managersRes] = await Promise.all([
      payload.find({
        collection: 'business-admin-info',
        where: { user: { in: adminIds } },
        pagination: false,
        depth: 1, // logos + photos come with their URLs
        overrideAccess: true,
      }),
      payload.find({
        collection: 'users',
        where: { and: [{ roles: { equals: 'client-manager' } }, { createdBy: { in: adminIds } }] },
        pagination: false,
        depth: 0,
        overrideAccess: true,
      }),
    ])
    const infoBy = new Map((infosRes.docs as any[]).map((i) => [String(relId(i.user)), i]))
    const managers = managersRes.docs as any[]
    const managerIds = managers.map((m) => m.id)

    // Manager details (name / title) + employees connected to each manager
    const [mInfoRes, invitesRes]: any[] = managerIds.length
      ? await Promise.all([
          payload
            .find({
              collection: 'manager-info',
              where: { user: { in: managerIds } },
              pagination: false,
              depth: 0,
              overrideAccess: true,
            })
            .catch(() => ({ docs: [] })),
          payload
            .find({
              collection: 'employee-invitations',
              where: { and: [{ manager: { in: managerIds } }, { status: { equals: 'accepted' } }] },
              pagination: false,
              depth: 0,
              overrideAccess: true,
            })
            .catch(() => ({ docs: [] })),
        ])
      : [{ docs: [] }, { docs: [] }]
    const mInfoBy = new Map((mInfoRes.docs as any[]).map((i) => [String(relId(i.user)), i]))
    const employeesByManager = new Map<string, Set<string>>()
    for (const inv of invitesRes.docs as any[]) {
      const m = String(relId(inv.manager))
      const e = relId(inv.employee)
      if (e == null) continue
      if (!employeesByManager.has(m)) employeesByManager.set(m, new Set())
      employeesByManager.get(m)!.add(String(e))
    }

    const data = (admins as any[]).map((a) => {
      const own = managers.filter((m) => String(relId(m.createdBy)) === String(a.id))
      const employees = new Set<string>()
      for (const m of own)
        for (const e of employeesByManager.get(String(m.id)) ?? []) employees.add(e)
      return {
        ...companyCard(a, infoBy.get(String(a.id)), {
          managers: own.length,
          employees: employees.size,
        }),
        managers: own.map((m) => {
          const i: any = mInfoBy.get(String(m.id))
          return {
            id: String(m.id),
            name: [i?.firstName, i?.lastName].filter(Boolean).join(' ').trim() || m.name || m.email,
            email: m.email || '',
            jobTitle: i?.jobTitle || '',
            employees: employeesByManager.get(String(m.id))?.size ?? 0,
          }
        }),
      }
    })
    return NextResponse.json({ data }, { headers: { 'Cache-Control': 'private, no-store' } })
  } catch (error) {
    console.error('❌ Failed to load companies:', error)
    return NextResponse.json({ message: 'Failed to load companies' }, { status: 500 })
  }
}
