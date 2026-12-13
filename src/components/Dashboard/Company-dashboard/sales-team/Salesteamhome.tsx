"use client"
// ══════════════════════════════════════════════════════════════════════
// FILE LOCATION:  src/components/Dashboard/Company-dashboard/sales-team/Salesteamhome.tsx   (REPLACE)
// Sales team → Home: welcome, the numbers that need attention (new demo bookings,
// new feature requests, companies, upcoming interviews) and shortcuts.
// ══════════════════════════════════════════════════════════════════════

import { Icon } from "@iconify/react"
import { useSession } from "next-auth/react"
import { useSalesTeam, type SalesTeamView } from "./Salesteamcontext"
import { useSalesTeamTranslations } from "@/utils/Salesteamtranslations"
import { useSalesSummary } from "@/utils/salesTeamApi"

const NAVY = "rgb(5,22,80)"
const NAVY_LIGHTER = "rgb(239,246,255)"

export default function SalesTeamHome() {
  const { t } = useSalesTeamTranslations()
  const { setView } = useSalesTeam()
  const { data: session } = useSession()
  const summary = useSalesSummary()
  const firstName = session?.user?.name?.split(" ")[0] ?? ""

  const tiles: { view: SalesTeamView; label: string; icon: string; value: number | undefined; alert?: boolean }[] = [
    { view: "demo_bookings", label: t.newDemoBookings, icon: "tabler:calendar-event", value: summary?.newDemoBookings, alert: true },
    { view: "feature_requests", label: t.newFeatureRequests, icon: "tabler:bulb", value: summary?.newFeatureRequests, alert: true },
    { view: "customers", label: t.companiesCount, icon: "tabler:building-skyscraper", value: summary?.companies },
    { view: "interviews", label: t.upcomingInterviews, icon: "tabler:calendar-user", value: summary?.upcomingInterviews },
  ]
  const shortcuts: { view: SalesTeamView; label: string; icon: string }[] = [
    { view: "create_company_admin", label: t.createCompanyAdmin, icon: "tabler:building-plus" },
    { view: "customers", label: t.customers, icon: "tabler:building-store" },
    { view: "demo_bookings", label: t.demoBookings, icon: "tabler:calendar-event" },
    { view: "interviews", label: t.interviews, icon: "tabler:calendar-user" },
    { view: "feature_requests", label: t.featureRequests, icon: "tabler:bulb" },
  ]

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="bg-white rounded-2xl border border-gray-200 p-6 sm:p-8 flex items-start gap-4">
        <div className="w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0" style={{ backgroundColor: NAVY_LIGHTER }}>
          <Icon icon="tabler:chart-line" className="w-6 h-6" style={{ color: NAVY }} />
        </div>
        <div className="min-w-0">
          <h1 className="text-xl sm:text-2xl font-bold text-gray-800">{t.welcome}{firstName ? `, ${firstName}` : ""}!</h1>
          <p className="text-sm text-gray-500 mt-1">{t.welcomeText}</p>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {tiles.map((s) => {
          const hot = !!s.alert && (s.value ?? 0) > 0
          return (
            <button key={s.view + s.label} onClick={() => setView(s.view)}
              className="bg-white rounded-2xl border border-gray-200 p-4 sm:p-5 text-left hover:border-blue-200 hover:shadow-sm transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-300">
              <div className="flex items-center justify-between">
                <Icon icon={s.icon} className="w-5 h-5" style={{ color: NAVY }} />
                {hot && <span className="w-2.5 h-2.5 rounded-full bg-red-500" aria-hidden />}
              </div>
              <p className="mt-3 text-2xl sm:text-3xl font-bold text-gray-900 tabular-nums">
                {summary ? s.value ?? 0 : <span className="inline-block w-8 h-7 rounded bg-gray-100 animate-pulse align-middle" />}
              </p>
              <p className="text-xs sm:text-sm text-gray-500 mt-1">{s.label}</p>
            </button>
          )
        })}
      </div>

      <div>
        <p className="text-xs font-semibold uppercase tracking-wide text-gray-400 mb-3">{t.quickLinks}</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {shortcuts.map((s) => (
            <button key={s.view} onClick={() => setView(s.view)}
              className="bg-white rounded-2xl border border-gray-200 p-4 flex items-center gap-3 text-left hover:border-blue-200 hover:shadow-sm transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-300">
              <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0" style={{ backgroundColor: NAVY_LIGHTER }}>
                <Icon icon={s.icon} className="w-5 h-5" style={{ color: NAVY }} />
              </div>
              <span className="text-sm font-semibold text-gray-800 flex-1">{s.label}</span>
              <Icon icon="tabler:chevron-right" className="w-4 h-4 text-gray-300" />
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
