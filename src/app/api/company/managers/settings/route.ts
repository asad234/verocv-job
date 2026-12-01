import { NextRequest, NextResponse } from 'next/server'
import { getToken } from 'next-auth/jwt'
import { getPayload } from 'payload'
import config from '@payload-config'
import { isValidPhone, sanitizePhone } from '@/utils/phone'
import { cleanPersonalNumber, isValidPersonalNumber } from '@/utils/personalNumbers'

const str = (v: unknown, max = 200) => (typeof v === 'string' ? v.trim().slice(0, max) : undefined)
const isEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)
const bad = (message: string, field: string) => {
  console.warn(`⚠️ Manager settings not saved — ${field}: ${message}`)
  return NextResponse.json({ message, field }, { status: 400 })
}
const PHONE_MSG = 'Enter a valid phone number (6–15 digits only, may start with +)'

async function requireManager(req: NextRequest): Promise<number | null> {
  const token = await getToken({
    req,
    secret: process.env.NEXTAUTH_SECRET || process.env.PAYLOAD_SECRET,
  })
  const id = Number(token?.id)
  const role = Array.isArray(token?.roles) ? token?.roles[0] : token?.roles
  if (!token?.id || !Number.isFinite(id) || role !== 'client-manager') return null
  return id
}

async function findInfo(payload: any, userId: number) {
  const { docs } = await payload.find({
    collection: 'manager-info',
    where: { user: { equals: userId } },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  })
  return (docs as any[])[0] ?? null
}

/** Copies the allowed keys (strings) from `src`, trimmed. */
function pickText(src: any, keys: readonly string[], max = 200) {
  const out: Record<string, string> = {}
  if (!src || typeof src !== 'object') return out
  for (const k of keys) if (k in src) out[k] = str(src[k], max) ?? ''
  return out
}

export async function GET(req: NextRequest) {
  try {
    const me = await requireManager(req)
    if (me === null) return NextResponse.json({ message: 'Not authorized' }, { status: 403 })
    const payload = await getPayload({ config })
    return NextResponse.json(
      { data: await findInfo(payload, me) },
      { status: 200, headers: { 'Cache-Control': 'private, no-store' } },
    )
  } catch (error) {
    console.error('❌ Failed to load manager-info:', error)
    return NextResponse.json({ message: 'Failed to load settings' }, { status: 500 })
  }
}

export async function PUT(req: NextRequest) {
  try {
    const me = await requireManager(req)
    if (me === null) return NextResponse.json({ message: 'Not authorized' }, { status: 403 })
    const body = await req.json().catch(() => null)
    if (!body || typeof body !== 'object')
      return NextResponse.json({ message: 'Invalid body' }, { status: 400 })

    // ── General ──
    const data: Record<string, any> = pickText(
      body,
      ['firstName', 'lastName', 'jobTitle', 'homeAddress'],
      150,
    )
    if ('email' in body) {
      const v = str(body.email, 200) ?? ''
      if (v && !isEmail(v)) return bad('Enter a valid work email', 'email')
      data.email = v
    }
    if ('privateEmail' in body) {
      const v = str(body.privateEmail, 200) ?? ''
      if (v && !isEmail(v)) return bad('Enter a valid private email', 'privateEmail')
      data.privateEmail = v
    }
    for (const k of ['phone', 'mobilePhone'] as const) {
      if (k in body) {
        const v = sanitizePhone(str(body[k], 40) ?? '')
        if (!isValidPhone(v)) return bad(PHONE_MSG, k)
        data[k] = v
      }
    }
    if ('personalNumber' in body) {
      const v = cleanPersonalNumber(str(body.personalNumber, 20) ?? '')
      if (!isValidPersonalNumber(v))
        return bad('Enter a valid personal number (YYYYMMDD-XXXX)', 'personalNumber')
      data.personalNumber = v
    }
    if ('gender' in body)
      data.gender = body.gender === 'male' || body.gender === 'female' ? body.gender : null
    if ('professionalBio' in body) data.professionalBio = str(body.professionalBio, 2000) ?? ''

    // ── Emergency contact ──
    if (body.emergencyContact && typeof body.emergencyContact === 'object') {
      const ec: Record<string, any> = pickText(
        body.emergencyContact,
        ['firstName', 'lastName', 'relationship'],
        120,
      )
      const email = str(body.emergencyContact.email, 200) ?? ''
      if (email && !isEmail(email))
        return bad('Enter a valid email for the emergency contact', 'emergencyContact.email')
      ec.email = email
      ec.phoneNumber = sanitizePhone(str(body.emergencyContact.phoneNumber, 40) ?? '')
      if (!isValidPhone(ec.phoneNumber)) return bad(PHONE_MSG, 'emergencyContact.phoneNumber')
      data.emergencyContact = ec
    }

    // ── Department ──
    if (body.department && typeof body.department === 'object') {
      const d: Record<string, any> = pickText(
        body.department,
        ['companyName', 'department', 'deptSize', 'deptFocus'],
        150,
      )
      d.deptGoals = str(body.department.deptGoals, 2000) ?? ''
      const since = str(body.department.managedSince, 30) ?? ''
      d.managedSince = /^\d{4}-\d{2}-\d{2}/.test(since) ? since : null
      data.department = d
    }

    // ── Preferences / notifications ──
    if (body.preferences && typeof body.preferences === 'object') {
      data.preferences = pickText(body.preferences, ['timezone', 'dateFormat'], 60)
    }
    if (body.notificationPreferences && typeof body.notificationPreferences === 'object') {
      const n: Record<string, boolean> = {}
      for (const k of [
        'emailNotif',
        'cvActivity',
        'placementAlert',
        'weeklyDigest',
        'scheduleReminders',
      ]) {
        if (k in body.notificationPreferences) n[k] = !!body.notificationPreferences[k]
      }
      data.notificationPreferences = n
    }

    const payload = await getPayload({ config })
    const existing = await findInfo(payload, me)
    try {
      const result = existing
        ? await payload.update({
            collection: 'manager-info',
            id: existing.id,
            data,
            overrideAccess: true,
          })
        : await payload.create({
            collection: 'manager-info',
            data: { ...data, user: me },
            overrideAccess: true,
          })
      return NextResponse.json({ data: result }, { status: 200 })
    } catch (e: any) {
      if (e?.name === 'ValidationError' || e?.status === 400) {
        const errors = e?.data?.errors ?? []
        return bad(
          errors.map((x: any) => `${x.path}: ${x.message}`).join(' · ') ||
            'Some fields are invalid',
          errors[0]?.path ?? '',
        )
      }
      throw e
    }
  } catch (error) {
    console.error('❌ Failed to save manager-info:', error)
    return NextResponse.json({ message: 'Failed to save settings' }, { status: 500 })
  }
}
