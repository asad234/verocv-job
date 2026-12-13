"use client"
// ══════════════════════════════════════════════════════════════════════
// FILE LOCATION:  src/components/Dashboard/Company-dashboard/sales-team/views/SalesInterviews.tsx   (NEW)
// WHAT IT DOES:   Sales team → Sales → Interviews: the SAME interview page the managers
//   and business admins use (calendar/list, booking, notes, evaluation, reschedule,
//   cancel, Google Calendar + Meet) — for quick meetings with companies.
//   The person picker lists every company admin (or type anyone by hand).
//   How: salesTeamBridge.ts points the page's requests to /api/sales-team/…
// ══════════════════════════════════════════════════════════════════════

import { useEffect } from "react"
import { Icon } from "@iconify/react"
import { useSalesTeamTranslations } from "@/utils/Salesteamtranslations"
import { useManagerTranslations } from "@/utils/Managertranslations"
import { installSalesTeamBridge } from "@/utils/salesTeamBridge"
// ⚠ Same import as in your manager dashboard page.tsx.
import ManagerInterviews from "@/components/Dashboard/Company-dashboard/manager/views/ManagerInterviews"

// Before the page mounts, so its first requests already go to the sales-team API.
installSalesTeamBridge()

export default function SalesInterviews() {
  const { language } = useSalesTeamTranslations()
  const { language: managerLanguage, setLanguage: setManagerLanguage } = useManagerTranslations()

  // ManagerInterviews reads its texts from useManagerTranslations — follow the sales-team language.
  useEffect(() => {
    if (managerLanguage !== language) setManagerLanguage(language)
  }, [language, managerLanguage, setManagerLanguage])

  const isEn = language === "en"
  return (
    <div>
      <div className="max-w-7xl mx-auto mb-4 flex items-start gap-3 rounded-xl border border-blue-100 bg-blue-50/60 px-4 py-3 text-sm text-blue-950">
        <Icon icon="tabler:calendar-user" className="w-5 h-5 mt-0.5 flex-shrink-0" />
        <p>
          <span className="font-semibold">{isEn ? "Meetings with companies." : "Möten med företag."}</span>{" "}
          {isEn
            ? "Book a quick interview with a company admin (or anyone — type their name and email), take notes and follow up."
            : "Boka en snabb intervju med en företagsadmin (eller vem som helst — skriv namn och e-post), anteckna och följ upp."}
        </p>
      </div>
      <ManagerInterviews />
    </div>
  )
}
