// ══════════════════════════════════════════════════════════════════════
// FILE LOCATION:  src/utils/server/salesInterviewScopes.ts   (NEW — server only)
// WHAT IT DOES:   Who is who when the sales team holds interviews / meetings with companies.
//   SALES_INTERVIEWER — the sales-team member books, takes notes and evaluates.
//                       A linked person must be a company admin (role "client-admin");
//                       anyone else can be booked by name + email.
//   Uses the same reusable handlers as the business admin (utils/server/interviewScopes.ts).
// ══════════════════════════════════════════════════════════════════════

import type { InterviewerScope } from '@/utils/server/interviewScopes'
import { requireSalesTeam } from '@/utils/server/salesTeam'

export const SALES_INTERVIEWER: InterviewerScope = {
  notAllowedMessage: 'You can only link company admins.',
  interviewer: async (req) => {
    const me = await requireSalesTeam(req)
    return me ? { id: me.id, raw: me } : null
  },
  canLinkCandidate: async (payload, _who, userId) => {
    const u: any = await payload
      .findByID({ collection: 'users', id: userId, depth: 0, overrideAccess: true, disableErrors: true })
      .catch(() => null)
    return u?.roles === 'client-admin'
  },
}
