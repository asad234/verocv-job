// ══════════════════════════════════════════════════════════════════════
// FILE LOCATION:  src/utils/server/salesTeam.ts   (NEW — server only)
// Shared by the sales-team API routes:
//   requireSalesTeam(req)   → the logged-in sales-team member (or VeroCV admin), else null
//   salesTeamEmails(payload)→ every active sales-team member's email (for notifications)
//   sendMail(...)           → one Resend email (never throws — returns { ok, error })
//   companyCard(...)        → a company admin + their company, ready for the Customers page
// ENV: RESEND_API_KEY (already set), RESEND_FROM (optional),
//      SALES_TEAM_EMAIL (optional — extra address that always gets the sales notifications)
// ══════════════════════════════════════════════════════════════════════

import type { NextRequest } from 'next/server'
import { getToken } from 'next-auth/jwt'
import { Resend } from 'resend'

export const FROM = process.env.RESEND_FROM || 'VeroCV <noreply@verocv.se>'
export const VEROCV_INBOX = process.env.DEMO_REQUEST_TO || 'info@verocv.se'

export const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;')
export const nl2br = (s: string) => esc(s).replace(/\n/g, '<br/>')
export const str = (v: unknown, max = 500) => (typeof v === 'string' ? v.trim().slice(0, max) : '')
export const isEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) && v.length <= 254
export const relId = (v: any) => (v == null || v === '' ? null : typeof v === 'object' ? v.id : v)

export interface SalesMember {
  id: number
  role: 'sales-team' | 'admin'
  email: string
  name: string
}

/** The logged-in sales-team member (VeroCV admins are allowed too), or null. */
export async function requireSalesTeam(req: NextRequest): Promise<SalesMember | null> {
  const token = await getToken({ req, secret: (process.env.NEXTAUTH_SECRET || process.env.PAYLOAD_SECRET) as string })
  const role = Array.isArray(token?.roles) ? token?.roles[0] : token?.roles
  const id = Number(token?.id)
  if (!token?.id || !Number.isFinite(id) || (role !== 'sales-team' && role !== 'admin')) return null
  return {
    id,
    role,
    email: typeof token.email === 'string' ? token.email : '',
    name: typeof token.name === 'string' ? token.name : '',
  }
}

/** Emails of all active sales-team members (+ SALES_TEAM_EMAIL), without duplicates. */
export async function salesTeamEmails(payload: any): Promise<string[]> {
  const { docs } = await payload
    .find({
      collection: 'users',
      where: { roles: { equals: 'sales-team' } },
      pagination: false,
      depth: 0,
      overrideAccess: true,
    })
    .catch(() => ({ docs: [] }))
  const list = (docs as any[])
    .filter((u) => u.status !== 'inactive' && typeof u.email === 'string' && isEmail(u.email))
    .map((u) => u.email.toLowerCase())
  if (process.env.SALES_TEAM_EMAIL && isEmail(process.env.SALES_TEAM_EMAIL)) list.push(process.env.SALES_TEAM_EMAIL.toLowerCase())
  return [...new Set(list)]
}

export interface MailInput {
  to: string[]
  bcc?: string[] | undefined
  replyTo?: string | undefined
  subject: string
  html: string
  text?: string | undefined
}

/** Sends one email with Resend. Never throws. */
export async function sendMail(m: MailInput): Promise<{ ok: boolean; error?: string }> {
  if (!process.env.RESEND_API_KEY) return { ok: false, error: 'Email is not configured (RESEND_API_KEY missing).' }
  const to = [...new Set(m.to.filter(isEmail))]
  if (!to.length) return { ok: false, error: 'No recipient' }
  const bcc = [...new Set((m.bcc ?? []).filter((e) => isEmail(e) && !to.includes(e)))]
  try {
    const resend = new Resend(process.env.RESEND_API_KEY)
    const res = await resend.emails.send({
      from: FROM,
      to,
      ...(bcc.length ? { bcc } : {}),
      ...(m.replyTo && isEmail(m.replyTo) ? { replyTo: m.replyTo } : {}),
      subject: m.subject,
      html: m.html,
      ...(m.text ? { text: m.text } : {}),
    })
    if (res.error) {
      console.error('❌ Resend failed:', res.error)
      return { ok: false, error: res.error.message || 'The email could not be sent.' }
    }
    return { ok: true }
  } catch (e) {
    console.error('❌ Resend failed:', e)
    return { ok: false, error: (e as Error).message || 'The email could not be sent.' }
  }
}

/** Simple branded email layout. `body` is already-escaped HTML. */
export function emailLayout(title: string, body: string) {
  return `<!doctype html><html><body style="margin:0;background:#f1f5f9">
  <div style="font-family:Arial,Helvetica,sans-serif;max-width:600px;margin:0 auto;padding:28px 16px;color:#0f172a;font-size:14px;line-height:1.6">
    <div style="background:#fff;border:1px solid #e2e8f0;border-radius:16px;overflow:hidden">
      <div style="background:#051650;color:#fff;padding:16px 22px;font-weight:bold;font-size:16px">VeroCV</div>
      <div style="padding:22px">
        <h2 style="margin:0 0 12px;font-size:18px;color:#051650">${esc(title)}</h2>
        ${body}
      </div>
    </div>
  </div></body></html>`
}

/** <table> rows for "label: value" (empty values are skipped). */
export function infoRows(rows: [string, string | undefined | null][]) {
  const tr = rows
    .filter(([, v]) => v)
    .map(
      ([k, v]) =>
        `<tr><td style="padding:6px 14px 6px 0;color:#64748b;font-size:13px;vertical-align:top;white-space:nowrap">${esc(k)}</td><td style="padding:6px 0;font-size:14px">${nl2br(String(v))}</td></tr>`,
    )
    .join('')
  return `<table style="border-collapse:collapse;width:100%">${tr}</table>`
}

/** URL of an upload-or-static image group ({ uploadImage, staticImage }), at depth ≥ 1. */
export function imageUrl(group: any): string | null {
  if (!group) return null
  const up = group.uploadImage
  if (up && typeof up === 'object' && up.url) return up.url
  return group.staticImage || null
}

/** A company admin + their company, as the Customers page shows it. `info` at depth 1. */
export function companyCard(user: any, info: any, stats: { managers: number; employees: number }) {
  const c = info?.company ?? {}
  const [first, ...rest] = String(user?.name ?? '').trim().split(/\s+/)
  return {
    adminId: String(user.id),
    company: {
      name: c.companyName || '',
      orgNumber: c.orgNumber || '',
      industry: c.industry || '',
      size: c.companySize || '',
      email: c.companyEmail || '',
      phone: c.companyPhone || '',
      website: c.companyWebsite || '',
      address: c.companyAddress || '',
      logo: imageUrl(c.companyLogo),
    },
    admin: {
      firstName: info?.firstName || first || '',
      lastName: info?.lastName || rest.join(' '),
      jobTitle: info?.jobTitle || '',
      email: user.email || '',
      phone: info?.phone || '',
      photo: imageUrl(info?.avatar),
      status: user.status || 'active',
    },
    stats,
    createdAt: user.createdAt || null,
  }
}
