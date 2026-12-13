// ══════════════════════════════════════════════════════════════════════
// FILE LOCATION:  src/app/(frontend)/api/sales-team/interviews/[id]/calendar/route.ts   (NEW)
// POST /api/sales-team/interviews/:id/calendar — add to Google Calendar / create the Meet link.
// ══════════════════════════════════════════════════════════════════════

import { interviewerCalendarHandler } from '@/utils/server/interviewScopes'
import { SALES_INTERVIEWER } from '@/utils/server/salesInterviewScopes'

export const POST = interviewerCalendarHandler(SALES_INTERVIEWER)
