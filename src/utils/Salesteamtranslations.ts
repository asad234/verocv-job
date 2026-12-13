"use client"
// ══════════════════════════════════════════════════════════════════════
// FILE LOCATION:  src/utils/Salesteamtranslations.ts   (REPLACE)
// Texts for the sales-team dashboard + the language switch (sv / en).
// Works like useBusinessAdminTranslations: the choice is remembered in the browser
// and every component using the hook updates when it changes.
// ══════════════════════════════════════════════════════════════════════

import { useCallback, useEffect, useState } from "react"

export type SalesTeamLanguage = "sv" | "en"

const STORAGE_KEY = "salesTeamLanguage"
const EVENT = "salesTeamLanguageChanged"

const sv = {
  salesTeam: "Säljteam",
  home: "Hem",
  dashboard: "Översikt",
  sales: "Försäljning",
  companies: "Företag",
  createCompanyAdmin: "Skapa företagsadmin",
  customers: "Kunder",
  demoBookings: "Demobokningar",
  interviews: "Intervjuer",
  featureRequests: "Funktionsönskemål",
  settings: "Inställningar",
  accountSettings: "Kontoinställningar",
  helpSupport: "Hjälp & Support",
  collapse: "Fäll ihop",
  expandSidebar: "Visa sidomeny",
  collapseSidebar: "Fäll ihop sidomeny",
  goHome: "Gå till startsidan",
  profile: "Profil",
  signOut: "Logga ut",
  // home
  welcome: "Välkommen",
  welcomeText: "Här samlas demobokningar, kunder, intervjuer och funktionsönskemål.",
  newDemoBookings: "Nya demobokningar",
  newFeatureRequests: "Nya önskemål",
  companiesCount: "Företag på VeroCV",
  upcomingInterviews: "Kommande intervjuer",
  quickLinks: "Genvägar",
  // coming soon
  comingSoon: "Kommer snart",
  comingSoonText: "Den här delen av säljteamets översikt byggs just nu.",
  backHome: "Till översikten",
  // account
  account: "Konto",
  name: "Namn",
  email: "E-post",
  role: "Roll",
  // help
  helpText: "Behöver du hjälp? Kontakta oss så hjälper vi dig.",
  contactUs: "Kontakta oss",
}

const en: typeof sv = {
  salesTeam: "Sales Team",
  home: "Home",
  dashboard: "Dashboard",
  sales: "Sales",
  companies: "Companies",
  createCompanyAdmin: "Create company admin",
  customers: "Customers",
  demoBookings: "Demo bookings",
  interviews: "Interviews",
  featureRequests: "Feature requests",
  settings: "Settings",
  accountSettings: "Account settings",
  helpSupport: "Help & Support",
  collapse: "Collapse",
  expandSidebar: "Expand sidebar",
  collapseSidebar: "Collapse sidebar",
  goHome: "Go to home",
  profile: "Profile",
  signOut: "Sign out",
  welcome: "Welcome",
  welcomeText: "Demo bookings, customers, interviews and feature requests — all in one place.",
  newDemoBookings: "New demo bookings",
  newFeatureRequests: "New requests",
  companiesCount: "Companies on VeroCV",
  upcomingInterviews: "Upcoming interviews",
  quickLinks: "Quick links",
  comingSoon: "Coming soon",
  comingSoonText: "This part of the sales dashboard is being built right now.",
  backHome: "Back to dashboard",
  account: "Account",
  name: "Name",
  email: "Email",
  role: "Role",
  helpText: "Need help? Get in touch and we'll help you.",
  contactUs: "Contact us",
}

export type SalesTeamTranslations = typeof sv
const TEXTS: Record<SalesTeamLanguage, SalesTeamTranslations> = { sv, en }

function readLanguage(): SalesTeamLanguage {
  try {
    return localStorage.getItem(STORAGE_KEY) === "en" ? "en" : "sv"
  } catch {
    return "sv"
  }
}

export function useSalesTeamTranslations() {
  const [language, setLang] = useState<SalesTeamLanguage>("sv")

  useEffect(() => {
    setLang(readLanguage())
    const onChange = () => setLang(readLanguage())
    window.addEventListener(EVENT, onChange)
    window.addEventListener("storage", onChange)
    return () => {
      window.removeEventListener(EVENT, onChange)
      window.removeEventListener("storage", onChange)
    }
  }, [])

  const setLanguage = useCallback((lang: SalesTeamLanguage) => {
    try { localStorage.setItem(STORAGE_KEY, lang) } catch { /* private mode — still switches */ }
    setLang(lang)
    window.dispatchEvent(new Event(EVENT))
  }, [])

  return { t: TEXTS[language], language, setLanguage }
}
