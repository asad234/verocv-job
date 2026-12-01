// ══════════════════════════════════════════════════════════════════════
// FILE LOCATION:  src/app/api/company/admin/manager-contracts/contract-employer/route.ts   (NEW)
// URL:            GET /api/company/admin/manager-contracts/contract-employer
// For the business admin writing a contract for a manager: their own company from
// Settings → Company, with the admin as contact person.
//   → { data: { companyName, orgNumber, companyAddress, contactPerson } }
// (PersonalInfoDialog asks /api/company/managers/contract-employer — adminContractsBridge
//  sends it here inside the business-admin dashboard.)
// ══════════════════════════════════════════════════════════════════════

import { NextRequest, NextResponse } from 'next/server'
import { getPayload } from 'payload'
import config from '@payload-config'
import { requireCompanyAdmin } from '@/utils/server/adminmanagers'
import { employerForAdmin } from '@/utils/server/contractEmployer'

export async function GET(req: NextRequest) {
  try {
    const admin = await requireCompanyAdmin(req)
    if (!admin) return NextResponse.json({ message: 'Not authorized' }, { status: 403 })
    const payload = await getPayload({ config })
    return NextResponse.json(
      { data: await employerForAdmin(payload, admin.id) },
      { headers: { 'Cache-Control': 'private, no-store' } },
    )
  } catch (error) {
    console.error('❌ Failed to load contract employer (admin):', error)
    return NextResponse.json({ message: 'Failed to load' }, { status: 500 })
  }
}
