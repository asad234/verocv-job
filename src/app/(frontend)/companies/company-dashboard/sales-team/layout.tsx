"use client"
// ══════════════════════════════════════════════════════════════════════
// FILE LOCATION:  src/app/(frontend)/companies/company-dashboard/sales-team/layout.tsx   (NEW)
// URL:            /companies/company-dashboard/sales-team
// Wraps the sales-team dashboard: only signed-in "sales-team" accounts (and VeroCV
// admins) get in — everyone else is sent to the sign-in page at /companies/sales-team.
// ══════════════════════════════════════════════════════════════════════

import type React from "react"
import { useEffect } from "react"
import { usePathname, useRouter } from "next/navigation"
import { useSession } from "next-auth/react"
import { SalesTeamProvider } from "@/components/Dashboard/Company-dashboard/sales-team/Salesteamcontext"
import SalesTeamLayout from "@/components/Dashboard/Company-dashboard/sales-team/Salesteamlayout"

const SIGN_IN = "/companies/sales-team"

export default function SalesTeamDashboardLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter()
  const pathname = usePathname()
  const { data: session, status } = useSession()
  const role = (session?.user as { roles?: string } | undefined)?.roles
  const allowed = status === "authenticated" && (role === "sales-team" || role === "admin")

  useEffect(() => {
    if (status === "loading" || allowed) return
    router.replace(`${SIGN_IN}?callbackUrl=${encodeURIComponent(pathname)}`)
  }, [status, allowed, pathname, router])

  if (!allowed) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="w-8 h-8 border-2 border-gray-300 border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  return (
    <SalesTeamProvider>
      <SalesTeamLayout>{children}</SalesTeamLayout>
    </SalesTeamProvider>
  )
}
