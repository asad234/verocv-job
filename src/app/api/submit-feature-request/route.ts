// ══════════════════════════════════════════════════════════════════════
// FILE LOCATION:  src/app/(frontend)/api/submit-feature-request/route.ts   (REPLACE — no more ClickUp)
//                 (your current file is app/api/submit-feature-request/route.ts — put this one
//                  in the same place and delete the old one; the URL stays the same)
// URL:            POST /api/submit-feature-request
// WHAT IT DOES:   "Feature request" form in the dashboards →
//                 • saved in the "feature-requests" collection (Sales team → Feature requests)
//                 • emailed to VeroCV (FEATURE_REQUEST_TO, default info@verocv.se)
//                   + every sales-team member, with Resend
//   Who sent it (name, email, role, company) is taken from the login.
//   Body: { featureName, featureDescription, experienceRating?, contactInfo? }
// ENV: RESEND_API_KEY · FEATURE_REQUEST_TO (optional) · CLICKUP_* are no longer needed
// ══════════════════════════════════════════════════════════════════════

import { NextRequest, NextResponse } from 'next/server'
import { getToken } from 'next-auth/jwt'
import { getPayload } from 'payload'
import config from '@payload-config'
import {
  emailLayout,
  esc,
  infoRows,
  isEmail,
  salesTeamEmails,
  sendMail,
  str,
} from '@/utils/server/salesTeam'
import { publicSiteUrl } from '@/utils/server/siteUrl'

const TO = process.env.FEATURE_REQUEST_TO || process.env.DEMO_REQUEST_TO || 'info@verocv.se'

const RATING: Record<string, string> = {
  '1': '1 – Dålig',
  '2': '2 – Okej',
  '3': '3 – Bra',
  '4': '4 – Mycket bra',
  '5': '5 – Utmärkt',
}
const ROLE: Record<string, string> = {
  'client-admin': 'Företagsadmin',
  'client-manager': 'Chef',
  client: 'Användare',
  'sales-team': 'Säljteam',
  admin: 'Admin',
}

/* Light spam protection: max 10 requests per IP per 10 minutes (per server instance) */
const hits = new Map<string, number[]>()
function rateLimited(ip: string) {
  const now = Date.now()
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < 10 * 60_000)
  recent.push(now)
  hits.set(ip, recent)
  return recent.length > 10
}

/** Name, email, role and company of the logged-in person (empty when not logged in). */
async function whoSent(req: NextRequest, payload: any) {
  const token = await getToken({
    req,
    secret: (process.env.NEXTAUTH_SECRET || process.env.PAYLOAD_SECRET) as string,
  }).catch(() => null)
  const id = Number(token?.id)
  if (!token?.id || !Number.isFinite(id)) return null
  const role = String(Array.isArray(token.roles) ? token.roles[0] : (token.roles ?? ''))
  let name = typeof token.name === 'string' ? token.name : ''
  let companyName = ''
  const one = (collection: string) =>
    payload
      .find({
        collection,
        where: { user: { equals: id } },
        limit: 1,
        depth: 0,
        overrideAccess: true,
      })
      .then((r: any) => r.docs[0])
      .catch(() => null)
  if (role === 'client-admin') {
    const i = await one('business-admin-info')
    companyName = i?.company?.companyName || ''
    name = [i?.firstName, i?.lastName].filter(Boolean).join(' ').trim() || name
  } else if (role === 'client-manager') {
    const i = await one('manager-info')
    companyName = i?.department?.companyName || i?.companyName || ''
    name = [i?.firstName, i?.lastName].filter(Boolean).join(' ').trim() || name
  }
  return { id, role, name, email: typeof token.email === 'string' ? token.email : '', companyName }
}

export async function POST(req: NextRequest) {
  try {
    const ip = (req.headers.get('x-forwarded-for') ?? '').split(',')[0]?.trim() || 'unknown'
    if (rateLimited(ip))
      return NextResponse.json(
        { message: 'Too many requests. Please try again later.' },
        { status: 429 },
      )

    const body = (await req.json().catch(() => null)) as Record<string, unknown> | null
    const featureName = str(body?.featureName, 200)
    const featureDescription = str(body?.featureDescription, 5000)
    const experienceRating = str(body?.experienceRating, 2)
    const contactInfo = str(body?.contactInfo, 254)
    if (!featureName || !featureDescription) {
      return NextResponse.json(
        { message: 'Feature name and description are required' },
        { status: 400 },
      )
    }

    const payload = await getPayload({ config })
    const who = await whoSent(req, payload)

    // 1. Save
    let id: string | null = null
    try {
      const doc: any = await payload.create({
        collection: 'feature-requests',
        data: {
          featureName,
          featureDescription,
          experienceRating,
          contactInfo,
          status: 'new',
          priority: 'normal',
          ...(who
            ? {
                submittedBy: who.id,
                submitterName: who.name,
                submitterEmail: isEmail(who.email) ? who.email : undefined,
                submitterRole: who.role,
                companyName: who.companyName,
              }
            : {}),
        } as any,
        overrideAccess: true,
      })
      id = String(doc.id)
    } catch (e) {
      console.error('⚠️ Could not save feature request:', e)
    }

    // 2. Email VeroCV + the sales team
    const salesTeam = await salesTeamEmails(payload)
    const link = `${publicSiteUrl(req)}/companies/company-dashboard/sales-team?view=feature_requests`
    const html = emailLayout(
      `Nytt funktionsönskemål: ${featureName}`,
      `<div style="margin:0 0 16px;padding:12px 14px;background:#eff6ff;border:1px solid #bfdbfe;border-radius:10px;white-space:pre-wrap">${esc(featureDescription)}</div>
       ${infoRows([
         ['Skickat av', who?.name || null],
         ['Företag', who?.companyName || null],
         ['Roll', who ? ROLE[who.role] || who.role : null],
         ['E-post', who?.email || null],
         ['Kontakt (formulär)', contactInfo || null],
         ['Upplevelse', RATING[experienceRating] || experienceRating || 'Ej angivet'],
       ])}
       ${id ? `<p style="margin:22px 0 0"><a href="${esc(link)}" style="display:inline-block;background:#051650;color:#fff;text-decoration:none;padding:10px 18px;border-radius:10px;font-weight:bold;font-size:13px">Öppna i säljteamets översikt</a></p>` : ''}`,
    )
    const replyTo = [who?.email, contactInfo].find((v): v is string => !!v && isEmail(v))
    const mail = await sendMail({
      to: [TO],
      bcc: salesTeam,
      ...(replyTo ? { replyTo } : {}),
      subject: `Funktionsönskemål: ${featureName}${who?.companyName ? ` (${who.companyName})` : ''}`,
      html,
      text: [
        `Nytt funktionsönskemål: ${featureName}`,
        '',
        featureDescription,
        '',
        who?.name && `Skickat av: ${who.name}${who.companyName ? `, ${who.companyName}` : ''}`,
        who?.email && `E-post: ${who.email}`,
        contactInfo && `Kontakt: ${contactInfo}`,
        `Upplevelse: ${RATING[experienceRating] || 'Ej angivet'}`,
      ]
        .filter((l) => typeof l === 'string')
        .join('\n'),
    })

    // Only a failure when it was neither saved nor emailed.
    if (!id && !mail.ok) {
      return NextResponse.json(
        { message: 'Your request could not be sent. Please try again.' },
        { status: 502 },
      )
    }
    return NextResponse.json(
      { message: 'Feature request submitted successfully', id },
      { status: 200 },
    )
  } catch (error) {
    console.error('❌ Feature request failed:', error)
    return NextResponse.json({ message: 'Internal Server Error' }, { status: 500 })
  }
}
