// ══════════════════════════════════════════════════════════════════════
// FILE LOCATION:  src/app/(frontend)/api/sales-team/google/route.ts   (NEW)
// GET · DELETE /api/sales-team/google — the member's Google Calendar connection (status / disconnect).
// ══════════════════════════════════════════════════════════════════════

import { interviewerGoogleHandlers } from '@/utils/server/interviewScopes'
import { SALES_INTERVIEWER } from '@/utils/server/salesInterviewScopes'

export const { GET, DELETE } = interviewerGoogleHandlers(SALES_INTERVIEWER)
