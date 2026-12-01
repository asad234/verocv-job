// GET /api/company/managers/contract-employer
// For a manager writing a contract: the employer details from the settings,
// with the manager as contact person.
import { NextRequest, NextResponse } from 'next/server'
import { getPayload } from 'payload'
import config from '@payload-config'
import { sessionUser } from '@/utils/server/imageUpload'
import { employerForManager } from '@/utils/server/contractEmployer'

export async function GET(req: NextRequest) {
  try {
    const me = await sessionUser(req)
    if (!me || me.role !== 'client-manager')
      return NextResponse.json({ message: 'Not authorized' }, { status: 403 })
    const payload = await getPayload({ config })
    return NextResponse.json(
      { data: await employerForManager(payload, me.id) },
      { headers: { 'Cache-Control': 'private, no-store' } },
    )
  } catch (error) {
    console.error('❌ Failed to load contract employer:', error)
    return NextResponse.json({ message: 'Failed to load' }, { status: 500 })
  }
}
