// ══════════════════════════════════════════════════════════════════════
// FILE LOCATION:  src/utils/server/salesDtos.ts   (NEW — server only)
// What the sales-team pages get for a demo booking / feature request.
// ══════════════════════════════════════════════════════════════════════

const userName = (u: any) => (u && typeof u === 'object' ? u.name || u.email || '' : '')
const userId = (u: any) => (u == null ? null : String(typeof u === 'object' ? u.id : u))

export function toDemoBookingDto(d: any) {
  return {
    id: String(d.id),
    firstName: d.firstName || '',
    lastName: d.lastName || '',
    email: d.email || '',
    phone: d.phone || '',
    role: d.role || '',
    language: d.language === 'en' ? 'en' : 'sv',
    status: d.status || 'new',
    notes: d.notes || '',
    handledBy: userName(d.handledBy),
    companyAdminId: userId(d.companyAdmin),
    createdAt: d.createdAt,
    updatedAt: d.updatedAt,
  }
}

export function toFeatureRequestDto(d: any) {
  return {
    id: String(d.id),
    featureName: d.featureName || '',
    featureDescription: d.featureDescription || '',
    experienceRating: d.experienceRating || '',
    contactInfo: d.contactInfo || '',
    submitterName: d.submitterName || '',
    submitterEmail: d.submitterEmail || '',
    submitterRole: d.submitterRole || '',
    companyName: d.companyName || '',
    status: d.status || 'new',
    priority: d.priority || 'normal',
    assignedTo: userName(d.assignedTo),
    assignedToId: userId(d.assignedTo),
    internalNotes: d.internalNotes || '',
    messages: (Array.isArray(d.messages) ? d.messages : []).map((m: any) => ({
      id: String(m.id ?? ''),
      authorName: m.authorName || userName(m.author) || '',
      body: m.body || '',
      emailed: !!m.emailed,
      sentAt: m.sentAt || null,
    })),
    createdAt: d.createdAt,
    updatedAt: d.updatedAt,
  }
}
