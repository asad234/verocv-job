"use client"
// ══════════════════════════════════════════════════════════════════════
// FILE LOCATION:  src/app/(frontend)/companies/company-dashboard/sales-team/page.tsx   (REPLACE)
// Shows the sales-team page chosen in the sidebar.
// ══════════════════════════════════════════════════════════════════════

import type { JSX } from "react"
import { useSalesTeam } from "@/components/Dashboard/Company-dashboard/sales-team/Salesteamcontext"
import SalesTeamHome from "@/components/Dashboard/Company-dashboard/sales-team/Salesteamhome"
import CreateCompanyAdmin from "@/components/Dashboard/Company-dashboard/sales-team/views/CreateCompanyAdmin"
import Customers from "@/components/Dashboard/Company-dashboard/sales-team/views/Customers"
import DemoBookings from "@/components/Dashboard/Company-dashboard/sales-team/views/DemoBookings"
import SalesInterviews from "@/components/Dashboard/Company-dashboard/sales-team/views/SalesInterviews"
import FeatureRequests from "@/components/Dashboard/Company-dashboard/sales-team/views/FeatureRequests"
import { SalesTeamAccount, SalesTeamHelp } from "@/components/Dashboard/Company-dashboard/sales-team/views/SalesTeamViews"

const SalesTeamPage = (): JSX.Element => {
  const { view } = useSalesTeam()

  const renderView = () => {
    switch (view) {
      case "home": return <SalesTeamHome />
      case "create_company_admin": return <CreateCompanyAdmin />
      case "customers": return <Customers />
      case "demo_bookings": return <DemoBookings />
      case "interviews": return <SalesInterviews />
      case "feature_requests": return <FeatureRequests />
      case "account": return <SalesTeamAccount />
      case "help": return <SalesTeamHelp />
      default: return <p className="text-red-500">Invalid view selected.</p>
    }
  }

  return <div className="p-0 sm:p-2">{renderView()}</div>
}

export default SalesTeamPage
