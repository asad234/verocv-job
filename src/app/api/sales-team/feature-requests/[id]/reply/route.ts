// ══════════════════════════════════════════════════════════════════════
// FILE LOCATION:  src/app/(frontend)/api/sales-team/feature-requests/[id]/reply/route.ts   (NEW)
// URL:            POST /api/sales-team/feature-requests/:id/reply
//                 body: { body: string, emailRequester: boolean }
// WHAT IT DOES:   Adds a message to the request's conversation.
//   emailRequester = true  → also emailed (Resend) to the person who sent the request;
//                            their reply comes straight back to the sales-team member.
//   emailRequester = false → internal comment, only the sales team sees it.
// ══════════════════════════════════════════════════════════════════════

import { NextRequest, NextResponse } from 'next/server'
import { getPayload } from 'payload'
import config from '@payload-config'
import {
  emailLayout,
  esc,
  isEmail,
  nl2br,
  relId,
  requireSalesTeam,
  sendMail,
  VEROCV_INBOX,
} from '@/utils/server/salesTeam'
import { toFeatureRequestDto } from '@/utils/server/salesDtos'

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const me = await requireSalesTeam(req)
    if (!me) return NextResponse.json({ message: 'Not authorized' }, { status: 403 })
    const { id } = await params
    const input = (await req.json().catch(() => null)) as Record<string, unknown> | null
    const text = typeof input?.body === 'string' ? input.body.trim().slice(0, 5000) : ''
    if (!text) return NextResponse.json({ message: 'Write a message first' }, { status: 400 })
    const emailRequester = input?.emailRequester === true

    const payload = await getPayload({ config })
    const fr: any = await payload.findByID({
      collection: 'feature-requests',
      id,
      depth: 0,
      overrideAccess: true,
      disableErrors: true,
    })
    if (!fr) return NextResponse.json({ message: 'Not found' }, { status: 404 })

    // Where to email: the requester's login email, else the contact info if it is an email.
    const to =
      [fr.submitterEmail, fr.contactInfo]
        .map((v) =>
          String(v ?? '')
            .trim()
            .toLowerCase(),
        )
        .find(isEmail) || ''
    let emailed = false
    let emailError: string | undefined
    if (emailRequester) {
      if (!to)
        return NextResponse.json(
          { message: "There's no email address for the person who sent this request." },
          { status: 400 },
        )
      const html = emailLayout(
        `Om ditt önskemål: ${fr.featureName}`,
        `<p style="margin:0 0 12px">Hej${fr.submitterName ? ` ${esc(String(fr.submitterName).split(' ')[0] ?? '')}` : ''}!</p>
         <div style="margin:0 0 16px">${nl2br(text)}</div>
         <p style="margin:0 0 16px">Svara gärna direkt på det här mejlet.</p>
         <p style="margin:0">Vänliga hälsningar,<br/>${esc(me.name || 'VeroCV')}<br/>VeroCV</p>
         <div style="margin-top:22px;padding:12px 14px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;color:#475569;font-size:13px">
           <b>Ditt önskemål:</b> ${esc(fr.featureName)}<br/>${nl2br(String(fr.featureDescription || '').slice(0, 1500))}
         </div>`,
      )
      const res = await sendMail({
        to: [to],
        bcc: [VEROCV_INBOX],
        replyTo: me.email || VEROCV_INBOX,
        subject: `Re: ${fr.featureName} — VeroCV`,
        html,
        text: `${text}\n\n— ${me.name || 'VeroCV'}, VeroCV`,
      })
      emailed = res.ok
      emailError = res.error
      if (!res.ok)
        return NextResponse.json(
          { message: res.error || 'The email could not be sent.' },
          { status: 502 },
        )
    }

    const messages = (Array.isArray(fr.messages) ? fr.messages : []).map((m: any) => ({
      id: m.id,
      author: relId(m.author),
      authorName: m.authorName,
      body: m.body,
      emailed: !!m.emailed,
      sentAt: m.sentAt,
    }))
    messages.push({
      author: me.id,
      authorName: me.name || me.email,
      body: text,
      emailed,
      sentAt: new Date().toISOString(),
    })

    const doc = await payload.update({
      collection: 'feature-requests',
      id,
      data: {
        messages,
        // Answering a new request moves it to "Reviewing".
        ...(fr.status === 'new' ? { status: 'reviewing' } : {}),
        ...(fr.assignedTo ? {} : { assignedTo: me.id }),
      } as any,
      depth: 1,
      overrideAccess: true,
    })
    return NextResponse.json({
      data: toFeatureRequestDto(doc),
      emailed,
      ...(emailError ? { emailError } : {}),
    })
  } catch (error) {
    console.error('❌ Failed to reply to feature request:', error)
    return NextResponse.json({ message: 'Failed to send' }, { status: 500 })
  }
}
