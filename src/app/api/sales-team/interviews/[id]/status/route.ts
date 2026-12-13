// ══════════════════════════════════════════════════════════════════════
// FILE LOCATION:  src/app/(frontend)/api/sales-team/interviews/[id]/status/route.ts   (NEW)
// POST /api/sales-team/interviews/:id/status — completed / cancelled / no-show.
// ══════════════════════════════════════════════════════════════════════

import { interviewerStatusHandler } from '@/utils/server/interviewScopes'
import { SALES_INTERVIEWER } from '@/utils/server/salesInterviewScopes'

export const POST = interviewerStatusHandler(SALES_INTERVIEWER)
