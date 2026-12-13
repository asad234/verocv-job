// ══════════════════════════════════════════════════════════════════════
// FILE LOCATION:  src/app/(frontend)/api/sales-team/interviews/route.ts   (NEW)
// GET · POST /api/sales-team/interviews — list / book the sales-team member's interviews.
// ══════════════════════════════════════════════════════════════════════

import { interviewerListHandlers } from '@/utils/server/interviewScopes'
import { SALES_INTERVIEWER } from '@/utils/server/salesInterviewScopes'

export const { GET, POST } = interviewerListHandlers(SALES_INTERVIEWER)
