"use client"
// ══════════════════════════════════════════════════════════════════════
// FILE LOCATION:  src/components/Dashboard/Company-dashboard/sales-team/Salesteamsidebar.tsx   (REPLACE)
// Menu: Home · Companies (Create company admin, Customers) · Sales (Demo bookings, Interviews)
//       · Feature requests · Settings. Red badges = new demo bookings / new feature requests.
// Sales-team sidebar — same look and behaviour as the business-admin sidebar:
// groups that open/close, collapse to icons on desktop, slide-in on phones,
// clicking the logo opens the dashboard home.
// ══════════════════════════════════════════════════════════════════════

import type React from "react"
import { useState, useRef, useEffect } from "react"
import clsx from "clsx"
import { Icon } from "@iconify/react"
import Image from "next/image"
import type { SalesTeamView } from "./Salesteamcontext"
import { useSalesTeamTranslations } from "@/utils/Salesteamtranslations"
import { useSalesSummary } from "@/utils/salesTeamApi"

interface SalesTeamSidebarProps {
  isOpen: boolean
  setOpen: (v: boolean) => void
  isCollapsed: boolean
  setCollapsed: (v: boolean) => void
  currentView: SalesTeamView
  onViewChange: (view: SalesTeamView) => void
}

type MenuLeaf = { view: SalesTeamView; label: string; badge?: number }

interface MenuItem {
  id: string
  label: string
  icon: string
  view?: SalesTeamView
  badge?: number
  subItems?: MenuLeaf[]
}

const SalesTeamSidebar: React.FC<SalesTeamSidebarProps> = ({
  isOpen, setOpen, isCollapsed, setCollapsed, currentView, onViewChange,
}) => {
  const { t } = useSalesTeamTranslations()
  const summary = useSalesSummary()

  const [expandedMobile, setExpandedMobile] = useState<Record<string, boolean>>({ companies: true })
  const [expandedDesktop, setExpandedDesktop] = useState<string | null>("companies")
  const [isAnimating, setIsAnimating] = useState(false)
  const sidebarRef = useRef<HTMLDivElement>(null)

  const menuItems: MenuItem[] = [
    {
      id: "home", label: t.home, icon: "tabler:home",
      subItems: [{ view: "home", label: t.dashboard }],
    },
    {
      id: "companies", label: t.companies, icon: "tabler:building-skyscraper",
      subItems: [
        { view: "create_company_admin", label: t.createCompanyAdmin },
        { view: "customers", label: t.customers },
      ],
    },
    {
      id: "sales", label: t.sales, icon: "tabler:chart-line",
      subItems: [
        { view: "demo_bookings", label: t.demoBookings, badge: summary?.newDemoBookings ?? 0 },
        { view: "interviews", label: t.interviews },
      ],
    },
    {
      id: "features", label: t.featureRequests, icon: "tabler:bulb", view: "feature_requests",
      badge: summary?.newFeatureRequests ?? 0,
    },
    {
      id: "settings", label: t.settings, icon: "tabler:settings",
      subItems: [
        { view: "account", label: t.accountSettings },
        { view: "help", label: t.helpSupport },
      ],
    },
  ]

  // Open the group that holds the current view.
  useEffect(() => {
    const owner = menuItems.find(m => m.subItems?.some(s => s.view === currentView))
    if (!owner) return
    setExpandedDesktop(owner.id)
    setExpandedMobile(p => (p[owner.id] ? p : { ...p, [owner.id]: true }))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentView])

  const toggleMobile = (id: string) => {
    if (isAnimating) return
    setIsAnimating(true)
    setExpandedMobile(p => ({ ...p, [id]: !p[id] }))
    setTimeout(() => setIsAnimating(false), 300)
  }
  const toggleDesktop = (id: string) => {
    if (isAnimating) return
    setIsAnimating(true)
    setExpandedDesktop(p => (p === id ? null : id))
    setTimeout(() => setIsAnimating(false), 300)
  }

  // Phones: tap outside closes the sidebar.
  useEffect(() => {
    const h = (e: MouseEvent) => {
      if (window.innerWidth < 640 && isOpen && sidebarRef.current &&
        !sidebarRef.current.contains(e.target as Node) &&
        !(e.target as HTMLElement).closest("button[aria-label='Open sidebar']"))
        setOpen(false)
    }
    document.addEventListener("mousedown", h)
    return () => document.removeEventListener("mousedown", h)
  }, [isOpen, setOpen])

  const isMenuActive = (item: MenuItem) =>
    (item.view !== undefined && currentView === item.view) ||
    (item.subItems?.some(s => s.view === currentView) ?? false)
  const isExp = (id: string) => (window.innerWidth < 640 ? !!expandedMobile[id] : expandedDesktop === id)

  const switchView = (view: SalesTeamView) => {
    onViewChange(view)
    if (window.innerWidth < 640) setOpen(false)
  }

  const handleMain = (item: MenuItem) => {
    if (item.view) { switchView(item.view); return }
    if (window.innerWidth < 640) toggleMobile(item.id)
    else if (isCollapsed) { setCollapsed(false); setExpandedDesktop(item.id) }
    else toggleDesktop(item.id)
  }

  return (
    <aside ref={sidebarRef} className={clsx(
      "fixed sm:sticky top-0 transform transition-all duration-300 ease-in-out z-50 sm:z-0",
      "bg-white border-r border-gray-200 flex-shrink-0 h-screen flex flex-col",
      isOpen ? "translate-x-0" : "-translate-x-full", "sm:translate-x-0",
      isCollapsed ? "sm:w-20" : "sm:w-64", "w-64",
    )}>

      {/* Logo → Home */}
      <div className={clsx("p-4 flex items-center flex-shrink-0 border-b border-gray-100",
        isCollapsed ? "sm:justify-center" : "sm:justify-between", "justify-between")}>
        <button type="button" onClick={() => switchView("home")} aria-label={t.goHome}
          className="flex items-center gap-2 rounded-md focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-300">
          <Image src="/logo/logovero.svg" alt="VeroCV" width={310} height={150}
            className={clsx("object-contain", isCollapsed ? "w-8" : "w-28")} />
          {!isCollapsed && (
            <span className="text-[10px] font-bold tracking-widest uppercase px-2 py-0.5 rounded-full border"
              style={{ color: "rgb(5,22,80)", backgroundColor: "rgb(239,246,255)", borderColor: "rgb(191,219,254)" }}>
              {t.salesTeam}
            </span>
          )}
        </button>
        <button onClick={() => setOpen(false)} className="sm:hidden text-gray-500 hover:text-gray-700 p-2 -mr-2" aria-label="Close sidebar">
          <Icon icon="tabler:x" className="w-6 h-6" />
        </button>
      </div>

      {/* Nav */}
      <div className="flex-1 overflow-y-auto py-4">
        <ul className="space-y-1 px-2">
          {menuItems.map(item => {
            const active = isMenuActive(item)
            return (
              <li key={item.id}>
                <div className="relative">
                  <button onClick={() => handleMain(item)} aria-expanded={item.subItems ? isExp(item.id) : undefined}
                    className={clsx(
                      "w-full text-left p-3 flex items-center rounded-md transition-all duration-200 focus:outline-none relative",
                      isCollapsed ? "sm:justify-center" : "sm:justify-between", "justify-between",
                      active ? "bg-indigo-50 text-blue-900 font-medium" : "text-gray-600 hover:bg-gray-50 hover:text-gray-900",
                    )}>
                    {active && <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-8 bg-blue-800 rounded-r-full" />}
                    <div className="flex items-center gap-2 relative">
                      <Icon icon={item.icon} className={clsx("w-5 h-5 flex-shrink-0", active && "ml-2")} />
                      {!isCollapsed && <span>{item.label}</span>}
                      {(() => {
                        const n = item.badge ?? item.subItems?.reduce((a, s) => a + (s.badge ?? 0), 0) ?? 0
                        if (!n || (item.subItems && isExp(item.id) && !isCollapsed)) return null
                        return isCollapsed
                          ? <span className="absolute -top-1.5 -right-1.5 w-2.5 h-2.5 rounded-full bg-red-500 ring-2 ring-white" aria-label={`${n}`} />
                          : <span className="ml-1 min-w-[18px] h-[18px] px-1 rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center">{n > 99 ? "99+" : n}</span>
                      })()}
                    </div>
                    {!isCollapsed && item.subItems && (
                      <Icon icon={isExp(item.id) ? "tabler:chevron-up" : "tabler:chevron-down"} className="w-4 h-4 flex-shrink-0" />
                    )}
                  </button>

                  {!isCollapsed && item.subItems && (
                    <div className={clsx("overflow-hidden transition-all duration-300 ease-in-out",
                      isExp(item.id) ? "max-h-screen" : "max-h-0")}>
                      <ul className="space-y-1 pl-3 mt-1">
                        {item.subItems.map(sub => {
                          const sa = currentView === sub.view
                          return (
                            <li key={sub.view}>
                              <button onClick={() => switchView(sub.view)} className={clsx(
                                "w-full text-left block p-2 text-sm rounded-md transition-all duration-200 relative focus:outline-none",
                                sa ? "bg-indigo-100 text-blue-900 font-medium" : "text-gray-600 hover:bg-gray-50 hover:text-gray-900",
                              )}>
                                {sa && <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1.5 h-1.5 bg-blue-800 rounded-full ml-1" />}
                                <span className={clsx("flex items-center justify-between gap-2", sa && "ml-3")}>
                                  {sub.label}
                                  {!!sub.badge && (
                                    <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center">
                                      {sub.badge > 99 ? "99+" : sub.badge}
                                    </span>
                                  )}
                                </span>
                              </button>
                            </li>
                          )
                        })}
                      </ul>
                    </div>
                  )}
                </div>
              </li>
            )
          })}
        </ul>
      </div>

      {/* Collapse */}
      <div className="p-4 border-t border-gray-200 flex-shrink-0">
        <button onClick={() => setCollapsed(!isCollapsed)}
          className={clsx("hidden sm:flex items-center w-full py-2 rounded-md font-bold text-blue-900 hover:bg-gray-50 focus:outline-none transition-all duration-200",
            isCollapsed ? "justify-center" : "justify-start")}
          aria-label={isCollapsed ? t.expandSidebar : t.collapseSidebar}>
          <Icon icon={isCollapsed ? "tabler:layout-sidebar-right-expand" : "tabler:layout-sidebar-right-collapse"} className="w-5 h-5 text-blue-900" />
          {!isCollapsed && <span className="ml-2 font-bold text-blue-900">{t.collapse}</span>}
        </button>
      </div>
    </aside>
  )
}

export default SalesTeamSidebar
