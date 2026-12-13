"use client"
// ══════════════════════════════════════════════════════════════════════
// FILE LOCATION:  src/components/Dashboard/Company-dashboard/sales-team/Salesteamcontext.tsx   (REPLACE)
// Which page ("view") of the sales-team dashboard is open. Kept in the URL (?view=…),
// so a refresh, the back button and links in emails open the right page.
// NEW: create_company_admin · customers · demo_bookings · interviews · feature_requests,
//      and a prefill for "Create company admin" (e.g. from a demo booking).
// ══════════════════════════════════════════════════════════════════════

import type React from "react"
import { createContext, useCallback, useContext, useEffect, useState } from "react"

export type SalesTeamView =
  | "home"
  | "create_company_admin"
  | "customers"
  | "demo_bookings"
  | "interviews"
  | "feature_requests"
  | "account"
  | "help"

const VIEWS: SalesTeamView[] = [
  "home", "create_company_admin", "customers", "demo_bookings", "interviews", "feature_requests", "account", "help",
]
const isView = (v: string | null): v is SalesTeamView => !!v && (VIEWS as string[]).includes(v)

/** Fills in "Create company admin" — e.g. from a demo booking. */
export interface CompanyAdminPrefill {
  firstName?: string
  lastName?: string
  email?: string
  phone?: string
  jobTitle?: string
  language?: "sv" | "en"
  demoBookingId?: string
}

interface SalesTeamContextValue {
  view: SalesTeamView
  setView: (view: SalesTeamView) => void
  prefill: CompanyAdminPrefill | null
  /** Opens "Create company admin" with these details filled in. */
  createCompanyAdminFrom: (p: CompanyAdminPrefill) => void
  clearPrefill: () => void
}

const SalesTeamContext = createContext<SalesTeamContextValue | null>(null)

export function SalesTeamProvider({ children }: { children: React.ReactNode }) {
  const [view, setViewState] = useState<SalesTeamView>("home")
  const [prefill, setPrefill] = useState<CompanyAdminPrefill | null>(null)

  useEffect(() => {
    const fromUrl = () => {
      const v = new URLSearchParams(window.location.search).get("view")
      setViewState(isView(v) ? v : "home")
    }
    fromUrl()
    window.addEventListener("popstate", fromUrl)
    return () => window.removeEventListener("popstate", fromUrl)
  }, [])

  const setView = useCallback((next: SalesTeamView) => {
    setViewState(next)
    const url = new URL(window.location.href)
    if (next === "home") url.searchParams.delete("view")
    else url.searchParams.set("view", next)
    if (url.toString() !== window.location.href) window.history.pushState(null, "", url)
    window.scrollTo({ top: 0 })
  }, [])

  const createCompanyAdminFrom = useCallback((p: CompanyAdminPrefill) => {
    setPrefill(p)
    setView("create_company_admin")
  }, [setView])

  const clearPrefill = useCallback(() => setPrefill(null), [])

  return (
    <SalesTeamContext.Provider value={{ view, setView, prefill, createCompanyAdminFrom, clearPrefill }}>
      {children}
    </SalesTeamContext.Provider>
  )
}

export function useSalesTeam(): SalesTeamContextValue {
  const ctx = useContext(SalesTeamContext)
  if (!ctx) throw new Error("useSalesTeam must be used inside <SalesTeamProvider>")
  return ctx
}
