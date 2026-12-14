// ══════════════════════════════════════════════════════════════════════
// FILE LOCATION:  src/app/(frontend)/api/sales-team/create-company-admin/route.ts   (NEW)
// URL:            POST /api/sales-team/create-company-admin
// WHAT IT DOES:   The sales team creates a new customer: a company admin account
//                 (role "client-admin") + the company's details in business-admin-info,
//                 then emails the login details (Resend). Works like "Create manager".
//   • workEmail       → the admin LOGS IN with this
//   • sendTo          → where the login email goes (empty = the work email)
//   • demoBookingId   → optional: the demo booking this came from (marked as "won")
// Body: { companyName, orgNumber?, industry?, companySize?, companyWebsite?, companyPhone?,
//         companyAddress?, firstName, lastName, jobTitle?, phone?, workEmail, password,
//         sendInvite?, sendTo?, note?, language?, demoBookingId? }
// ══════════════════════════════════════════════════════════════════════

import { NextRequest, NextResponse } from 'next/server'
import { getPayload } from 'payload'
import config from '@payload-config'
import { isEmail, requireSalesTeam, str } from '@/utils/server/salesTeam'
import { sendCompanyAdminWelcomeEmail } from '@/utils/server/companyAdminWelcomeEmail'
import { publicSiteUrl } from '@/utils/server/siteUrl'
import { isValidPhone, sanitizePhone } from '@/utils/phone'

function passwordProblem(pw: string): string | null {
  if (pw.length < 8) return 'Password must be at least 8 characters'
  if (pw.length > 128) return 'Password is too long'
  if (!/[A-Za-z]/.test(pw) || !/\d/.test(pw)) return 'Password must contain letters and numbers'
  return null
}

export async function POST(req: NextRequest) {
  try {
    const me = await requireSalesTeam(req)
    if (!me) return NextResponse.json({ message: 'Not authorized' }, { status: 403 })

    const body = (await req.json().catch(() => null)) as Record<string, unknown> | null
    if (!body) return NextResponse.json({ message: 'Invalid request' }, { status: 400 })

    const f = {
      companyName: str(body.companyName, 160),
      orgNumber: str(body.orgNumber, 40),
      industry: str(body.industry, 120),
      companySize: str(body.companySize, 40),
      companyWebsite: str(body.companyWebsite, 200),
      companyPhone: sanitizePhone(str(body.companyPhone, 40)),
      companyAddress: str(body.companyAddress, 300),
      firstName: str(body.firstName, 80),
      lastName: str(body.lastName, 80),
      jobTitle: str(body.jobTitle, 120),
      phone: sanitizePhone(str(body.phone, 40)),
      workEmail: str(body.workEmail, 254).toLowerCase(),
      sendTo: str(body.sendTo, 254).toLowerCase(),
      note: str(body.note, 2000),
    }
    const password = typeof body.password === 'string' ? body.password : ''
    const sendInvite = body.sendInvite !== false
    const language: 'sv' | 'en' = body.language === 'en' ? 'en' : 'sv'
    const demoBookingId = str(body.demoBookingId, 40)

    const fieldErrors: Record<string, string> = {}
    if (!f.companyName) fieldErrors.companyName = 'required'
    if (!f.firstName) fieldErrors.firstName = 'required'
    if (!f.lastName) fieldErrors.lastName = 'required'
    if (!f.workEmail) fieldErrors.workEmail = 'required'
    else if (!isEmail(f.workEmail)) fieldErrors.workEmail = 'invalid'
    if (f.sendTo && !isEmail(f.sendTo)) fieldErrors.sendTo = 'invalid'
    if (f.phone && !isValidPhone(f.phone)) fieldErrors.phone = 'invalid'
    if (f.companyPhone && !isValidPhone(f.companyPhone)) fieldErrors.companyPhone = 'invalid'
    const pwProblem = passwordProblem(password)
    if (pwProblem) fieldErrors.password = 'weak'
    if (Object.keys(fieldErrors).length) {
      return NextResponse.json(
        {
          message:
            pwProblem && Object.keys(fieldErrors).length === 1
              ? pwProblem
              : 'Please check the highlighted fields',
          fieldErrors,
        },
        { status: 400 },
      )
    }

    const payload = await getPayload({ config })

    const existing = await payload.find({
      collection: 'users',
      where: { email: { equals: f.workEmail } },
      limit: 1,
      depth: 0,
      overrideAccess: true,
    })
    if (existing.docs.length > 0) {
      return NextResponse.json(
        {
          message: 'There is already an account with this email',
          fieldErrors: { workEmail: 'taken' },
        },
        { status: 409 },
      )
    }

    // 1. The account
    const user: any = await payload.create({
      collection: 'users',
      data: {
        name: `${f.firstName} ${f.lastName}`,
        email: f.workEmail,
        password,
        roles: 'client-admin',
        authType: 'credentials',
        hasPassword: true,
        onboardingCompleted: true,
        status: 'active',
        createdBy: me.id, // the sales-team member who created the customer
      } as any,
      overrideAccess: true,
      // This route saves business-admin-info below — the Users hook mustn't create one too.
      context: { skipProfileRecord: true },
    })

    // 2. The company (business-admin-info).
    const info = {
      firstName: f.firstName,
      lastName: f.lastName,
      email: f.workEmail,
      phone: f.phone || null,
      jobTitle: f.jobTitle,
      company: {
        companyName: f.companyName,
        orgNumber: f.orgNumber,
        industry: f.industry,
        companySize: f.companySize,
        companyEmail: f.workEmail,
        companyPhone: f.companyPhone || null,
        companyWebsite: f.companyWebsite,
        companyAddress: f.companyAddress,
      },
    }
    const saveInfo = async () => {
      const { docs } = await payload.find({
        collection: 'business-admin-info',
        where: { user: { equals: user.id } },
        limit: 1,
        depth: 0,
        overrideAccess: true,
      })
      const doc: any = docs[0]
      if (doc)
        await payload.update({
          collection: 'business-admin-info',
          id: doc.id,
          data: info as any,
          overrideAccess: true,
        })
      else
        await payload.create({
          collection: 'business-admin-info',
          data: { user: user.id, ...info } as any,
          overrideAccess: true,
        })
    }
    try {
      await saveInfo()
    } catch {
      try {
        await saveInfo() // a record was created at the same moment by the hook → update it
      } catch (e) {
        console.error('⚠️ Failed to save business-admin-info for new company admin:', e)
      }
    }

    // 3. The demo booking this came from → "won"
    if (demoBookingId) {
      await payload
        .update({
          collection: 'demo-bookings',
          id: demoBookingId,
          data: { status: 'won', companyAdmin: user.id, handledBy: me.id } as any,
          overrideAccess: true,
        })
        .catch((e: unknown) => console.warn('⚠️ Could not update demo booking:', e))
    }

    // 4. Login details email
    let emailStatus: { sent: boolean; to?: string; error?: string } = { sent: false }
    if (sendInvite) {
      const to = f.sendTo || f.workEmail
      // Company accounts sign in at /companies/auth/login (COMPANY_LOGIN_URL overrides it).
      const loginUrl = process.env.COMPANY_LOGIN_URL || `${publicSiteUrl(req)}/companies/auth/login`
      const res = await sendCompanyAdminWelcomeEmail({
        to,
        firstName: f.firstName,
        loginEmail: f.workEmail,
        password,
        loginUrl,
        companyName: f.companyName,
        senderName: me.name,
        note: f.note,
        replyTo: me.email,
        language,
      })
      emailStatus = { sent: res.ok, to, ...(res.error ? { error: res.error } : {}) }
    }

    return NextResponse.json(
      { id: String(user.id), loginEmail: f.workEmail, emailStatus },
      { status: 201, headers: { 'Cache-Control': 'no-store' } },
    )
  } catch (error) {
    console.error('❌ Failed to create company admin:', error)
    return NextResponse.json(
      { message: 'Failed to create the company admin account' },
      { status: 500 },
    )
  }
}
