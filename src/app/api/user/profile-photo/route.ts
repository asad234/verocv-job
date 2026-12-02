// ══════════════════════════════════════════════════════════════════════
// FILE LOCATION:  src/app/api/user/profile-photo/route.ts   (NEW)
//                 (put it next to your other /api/user/... routes, e.g. /api/user/password —
//                  inside the (frontend) folder if that's where they are)
// URL:            /api/user/profile-photo
// The logged-in user's own profile photo (My account → Profile image) — works like the
// manager's and the business admin's photo:
//   GET     → { data: { url } }                       the current photo (or null)
//   POST    multipart "file" → { data: { url } }      JPG/PNG/GIF/WebP, max 2 MB, saved straight away
//   DELETE  → { data: { url: null } }                 removes it
// Saved on personal-information.profileImage (uploadImage = media doc, staticImage = its URL).
// ══════════════════════════════════════════════════════════════════════

import { NextRequest, NextResponse } from 'next/server'
import { getPayload } from 'payload'
import config from '@payload-config'
import {
  deleteMediaQuietly,
  readImage,
  relId,
  saveImage,
  sessionUser,
} from '@/utils/server/imageUpload'

const fail = (message: string, status: number) => NextResponse.json({ message }, { status })

async function findInfo(payload: any, userId: number) {
  const { docs } = await payload.find({
    collection: 'personal-information',
    where: { user: { equals: userId } },
    limit: 1,
    depth: 1, // so uploadImage comes with its url
    overrideAccess: true,
  })
  return (docs as any[])[0] ?? null
}

/** The photo's URL: the uploaded file, else the chosen picture (staticImage). */
function photoUrl(info: any): string | null {
  const pi = info?.profileImage
  if (!pi) return null
  if (pi.uploadImage && typeof pi.uploadImage === 'object' && pi.uploadImage.url)
    return pi.uploadImage.url
  return pi.staticImage || null
}

/** Saves profileImage. Payload checks the whole record, so a validation problem elsewhere
 *  (e.g. an old personal number) is reported instead of a 500. */
async function savePhoto(
  payload: any,
  info: any,
  profileImage: { uploadImage: number | null; staticImage: string | null },
) {
  await payload.update({
    collection: 'personal-information',
    id: info.id,
    data: { profileImage },
    overrideAccess: true,
  })
}

export async function GET(req: NextRequest) {
  const me = await sessionUser(req)
  if (!me) return fail('Not authorized', 401)
  const payload = await getPayload({ config })
  const info = await findInfo(payload, me.id)
  return NextResponse.json(
    { data: { url: photoUrl(info) } },
    { headers: { 'Cache-Control': 'private, no-store' } },
  )
}

export async function POST(req: NextRequest) {
  try {
    const me = await sessionUser(req)
    if (!me) return fail('Not authorized', 401)
    const img = await readImage(req)
    if ('error' in img) return fail(img.error, 400)

    const payload = await getPayload({ config })
    const info = await findInfo(payload, me.id)
    if (!info) return fail('Save your personal information (General) first, then add a photo.', 409)

    let saved: { id: number; url: string }
    try {
      saved = await saveImage(payload, img, 'Profile photo')
    } catch (e) {
      console.error('⚠️ Profile photo upload failed:', e)
      return fail('The photo could not be uploaded right now. Try again later.', 503)
    }
    try {
      await savePhoto(payload, info, { uploadImage: saved.id, staticImage: saved.url })
    } catch (e: any) {
      await deleteMediaQuietly(payload, saved.id) // don't leave the new picture behind
      if (e?.name === 'ValidationError') {
        const fields = (e?.data?.errors ?? [])
          .map((x: any) => x.label || x.path)
          .filter(Boolean)
          .join(', ')
        return fail(
          `Fix these fields under General first: ${fields || 'some fields are invalid'}`,
          400,
        )
      }
      throw e
    }
    const old = relId(info.profileImage?.uploadImage)
    if (old !== null && String(old) !== String(saved.id)) await deleteMediaQuietly(payload, old)
    return NextResponse.json({ data: { url: saved.url } })
  } catch (error) {
    console.error('❌ Failed to upload profile photo:', error)
    return fail('Failed to upload the photo', 500)
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const me = await sessionUser(req)
    if (!me) return fail('Not authorized', 401)
    const payload = await getPayload({ config })
    const info = await findInfo(payload, me.id)
    if (!info) return NextResponse.json({ data: { url: null } })
    await savePhoto(payload, info, { uploadImage: null, staticImage: null })
    await deleteMediaQuietly(payload, info.profileImage?.uploadImage)
    return NextResponse.json({ data: { url: null } })
  } catch (error) {
    console.error('❌ Failed to remove profile photo:', error)
    return fail('Failed to remove the photo', 500)
  }
}
