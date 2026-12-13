"use client"
// ══════════════════════════════════════════════════════════════════════
// FILE LOCATION:  src/components/Dashboard/Company-dashboard/sales-team/views/SalesTeamViews.tsx   (REPLACE)
// The simple sales-team pages:
//   • ComingSoon — for pages that aren't built yet
//   • SalesTeamAccount — Settings → Account (name, email, role from the login)
//   • SalesTeamHelp — Settings → Help & Support
// ══════════════════════════════════════════════════════════════════════

import { Icon } from "@iconify/react"
import { useSession } from "next-auth/react"
import { useSalesTeam } from "../Salesteamcontext"
import { useSalesTeamTranslations } from "@/utils/Salesteamtranslations"

const NAVY = "rgb(5,22,80)"
const NAVY_LIGHTER = "rgb(239,246,255)"

export function ComingSoon({ title, icon }: { title: string; icon: string }) {
  const { t } = useSalesTeamTranslations()
  const { setView } = useSalesTeam()
  return (
    <div className="space-y-4">
      <h1 className="text-xl sm:text-2xl font-bold text-gray-800">{title}</h1>
      <div className="bg-white rounded-2xl border border-gray-200 p-10 text-center">
        <div className="w-14 h-14 rounded-2xl mx-auto flex items-center justify-center mb-4" style={{ backgroundColor: NAVY_LIGHTER }}>
          <Icon icon={icon} className="w-7 h-7" style={{ color: NAVY }} />
        </div>
        <p className="text-base font-semibold text-gray-800">{t.comingSoon}</p>
        <p className="text-sm text-gray-500 mt-1">{t.comingSoonText}</p>
        <button onClick={() => setView("home")}
          className="mt-5 px-4 py-2 rounded-xl text-sm font-medium text-white" style={{ backgroundColor: NAVY }}>
          {t.backHome}
        </button>
      </div>
    </div>
  )
}

export function SalesTeamAccount() {
  const { t } = useSalesTeamTranslations()
  const { data: session } = useSession()
  const rows: [string, string][] = [
    [t.name, session?.user?.name ?? "—"],
    [t.email, session?.user?.email ?? "—"],
    [t.role, t.salesTeam],
  ]
  return (
    <div className="space-y-4">
      <h1 className="text-xl sm:text-2xl font-bold text-gray-800">{t.accountSettings}</h1>
      <div className="bg-white rounded-2xl border border-gray-200 divide-y divide-gray-100">
        {rows.map(([label, value]) => (
          <div key={label} className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-4 px-5 py-4">
            <span className="text-xs font-semibold uppercase tracking-wide text-gray-400 sm:w-40">{label}</span>
            <span className="text-sm text-gray-800 break-all">{value}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

export function SalesTeamHelp() {
  const { t } = useSalesTeamTranslations()
  return (
    <div className="space-y-4">
      <h1 className="text-xl sm:text-2xl font-bold text-gray-800">{t.helpSupport}</h1>
      <div className="bg-white rounded-2xl border border-gray-200 p-6 flex flex-col sm:flex-row sm:items-center gap-4">
        <p className="text-sm text-gray-600 flex-1">{t.helpText}</p>
        <a href="mailto:info@verocv.se"
          className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl text-sm font-medium text-white" style={{ backgroundColor: NAVY }}>
          <Icon icon="tabler:mail" className="w-4 h-4" />
          {t.contactUs}
        </a>
      </div>
    </div>
  )
}
