// ══════════════════════════════════════════════════════════════════════
// FILE LOCATION:  src/app/(frontend)/api/sales-team/interviews/[id]/route.ts   (NEW)
// GET · PATCH · DELETE /api/sales-team/interviews/:id — open, reschedule / notes / evaluation, delete.
// ══════════════════════════════════════════════════════════════════════

import { interviewerItemHandlers } from '@/utils/server/interviewScopes'
import { SALES_INTERVIEWER } from '@/utils/server/salesInterviewScopes'

export const { GET, PATCH, DELETE } = interviewerItemHandlers(SALES_INTERVIEWER)
