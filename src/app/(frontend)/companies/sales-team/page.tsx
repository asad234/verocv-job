"use client"
// ══════════════════════════════════════════════════════════════════════
// FILE LOCATION:  src/app/(frontend)/companies/sales-team/page.tsx   (NEW)
// URL:            /companies/sales-team
// The sales team's sign-in page. Already signed in as sales team → straight to the dashboard.
// ══════════════════════════════════════════════════════════════════════

import { Suspense, useEffect } from "react"
import { useRouter } from "next/navigation"
import { useSession } from "next-auth/react"
import SalesTeamSignInForm, { SALES_TEAM_DASHBOARD } from "@/components/Dashboard/Company-dashboard/sales-team/SalesTeamSignInForm"

export default function SalesTeamSignInPage() {
  const router = useRouter()
  const { data: session, status } = useSession()
  const role = (session?.user as { roles?: string } | undefined)?.roles
  const alreadyIn = status === "authenticated" && (role === "sales-team" || role === "admin")

  useEffect(() => {
    if (alreadyIn) router.replace(SALES_TEAM_DASHBOARD)
  }, [alreadyIn, router])

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 via-white to-blue-50 px-4 py-12">
      <div className="w-full max-w-lg">
        {status === "loading" || alreadyIn ? (
          <div className="flex justify-center py-20">
            <div className="w-8 h-8 border-2 border-slate-300 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : (
          // useSearchParams (in the form) needs a Suspense boundary in the App Router.
          <Suspense fallback={null}>
            <SalesTeamSignInForm />
          </Suspense>
        )}
      </div>
    </div>
  )
}
