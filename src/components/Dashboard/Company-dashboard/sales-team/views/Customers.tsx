"use client"
// ══════════════════════════════════════════════════════════════════════
// FILE LOCATION:  src/components/Dashboard/Company-dashboard/sales-team/views/Customers.tsx   (NEW)
// WHAT IT DOES:   Sales team → Companies → Customers: every company on VeroCV, with its
//   logo, details, admin/CEO (photo, title, email, phone), number of managers and employees.
//   Search by company, admin, email, org. number or industry. Click a company to see
//   everything, including its managers. GET /api/sales-team/companies
// ══════════════════════════════════════════════════════════════════════

import type React from "react"
import { useCallback, useEffect, useMemo, useState } from "react"
import { Icon } from "@iconify/react"
import { useSalesTeamTranslations } from "@/utils/Salesteamtranslations"
import { useSalesTeam } from "../Salesteamcontext"
import { api, formatDate, initialsOf, type Company } from "@/utils/salesTeamApi"

const NAVY = "rgb(5,22,80)"

const TX = {
  en: {
    title: "Customers", subtitle: "Every company that uses VeroCV.",
    search: "Search company, admin, email, org. number…", create: "Create company admin",
    empty: "No companies yet.", noMatch: "No companies match your search.", failed: "Couldn't load the companies.", retry: "Try again",
    managers: "Managers", employees: "Employees", since: "Customer since", admin: "Admin / CEO",
    company: "Company", orgNumber: "Org. number", industry: "Industry", size: "Size", email: "Email", phone: "Phone",
    website: "Website", address: "Address", noManagers: "No managers yet.", inactive: "Inactive", close: "Close",
    count: (n: number) => `${n} ${n === 1 ? "company" : "companies"}`, unnamed: "Company name not set",
  },
  sv: {
    title: "Kunder", subtitle: "Alla företag som använder VeroCV.",
    search: "Sök företag, admin, e-post, org.nr…", create: "Skapa företagsadmin",
    empty: "Inga företag än.", noMatch: "Inga företag matchar sökningen.", failed: "Kunde inte ladda företagen.", retry: "Försök igen",
    managers: "Chefer", employees: "Medarbetare", since: "Kund sedan", admin: "Admin / VD",
    company: "Företag", orgNumber: "Org.nr", industry: "Bransch", size: "Storlek", email: "E-post", phone: "Telefon",
    website: "Webbplats", address: "Adress", noManagers: "Inga chefer än.", inactive: "Inaktiv", close: "Stäng",
    count: (n: number) => `${n} företag`, unnamed: "Företagsnamn saknas",
  },
}

function Logo({ c, size = 48 }: { c: Company; size?: number }) {
  const [broken, setBroken] = useState(false)
  if (c.company.logo && !broken) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={c.company.logo} alt="" onError={() => setBroken(true)} style={{ width: size, height: size }} className="rounded-xl object-contain bg-white border border-gray-100 p-1 flex-shrink-0" />
  }
  return (
    <div style={{ width: size, height: size, backgroundColor: "rgb(239,246,255)", color: NAVY }}
      className="rounded-xl flex items-center justify-center font-bold text-sm flex-shrink-0">
      {initialsOf(c.company.name || c.admin.firstName)}
    </div>
  )
}

function Avatar({ src, name, size = 32 }: { src: string | null; name: string; size?: number }) {
  const [broken, setBroken] = useState(false)
  if (src && !broken) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={src} alt="" onError={() => setBroken(true)} style={{ width: size, height: size }} className="rounded-full object-cover flex-shrink-0" />
  }
  return (
    <div style={{ width: size, height: size, backgroundColor: NAVY }} className="rounded-full flex items-center justify-center text-white text-[11px] font-bold flex-shrink-0">
      {initialsOf(name)}
    </div>
  )
}

export default function Customers() {
  const { language } = useSalesTeamTranslations()
  const lang = language === "en" ? "en" : "sv"
  const tx = TX[lang]
  const { setView } = useSalesTeam()
  const [list, setList] = useState<Company[] | null>(null)
  const [error, setError] = useState(false)
  const [q, setQ] = useState("")
  const [open, setOpen] = useState<Company | null>(null)

  const load = useCallback(() => {
    setError(false)
    api<{ data: Company[] }>("/api/sales-team/companies")
      .then((r) => setList(r.data))
      .catch(() => setError(true))
  }, [])
  useEffect(load, [load])

  const shown = useMemo(() => {
    const s = q.trim().toLowerCase()
    if (!list || !s) return list ?? []
    return list.filter((c) =>
      [c.company.name, c.company.orgNumber, c.company.industry, c.admin.firstName, c.admin.lastName, c.admin.email, c.company.email]
        .join(" ").toLowerCase().includes(s))
  }, [list, q])

  return (
    <div className="max-w-7xl mx-auto space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-gray-800">{tx.title}</h1>
          <p className="text-sm text-gray-500">{tx.subtitle}{list ? ` · ${tx.count(list.length)}` : ""}</p>
        </div>
        <button onClick={() => setView("create_company_admin")}
          className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-white text-sm font-semibold" style={{ backgroundColor: NAVY }}>
          <Icon icon="tabler:building-plus" className="w-4 h-4" /> {tx.create}
        </button>
      </div>

      <div className="relative">
        <Icon icon="tabler:search" className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={tx.search}
          className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-gray-200 bg-white text-base sm:text-sm outline-none focus:ring-2 focus:ring-blue-100" />
      </div>

      {error ? (
        <div className="bg-white rounded-2xl border border-gray-200 p-8 text-center">
          <p className="text-sm text-gray-500 mb-3">{tx.failed}</p>
          <button onClick={load} className="px-4 py-2 rounded-lg text-sm text-white" style={{ backgroundColor: NAVY }}>{tx.retry}</button>
        </div>
      ) : !list ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {[0, 1, 2].map((i) => <div key={i} className="h-44 bg-white rounded-2xl border border-gray-200 animate-pulse" />)}
        </div>
      ) : shown.length === 0 ? (
        <div className="bg-white rounded-2xl border border-gray-200 p-10 text-center text-sm text-gray-500">
          <Icon icon="tabler:building-off" className="w-8 h-8 text-gray-300 mx-auto mb-2" />
          {list.length === 0 ? tx.empty : tx.noMatch}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {shown.map((c) => {
            const adminName = `${c.admin.firstName} ${c.admin.lastName}`.trim()
            return (
              <button key={c.adminId} onClick={() => setOpen(c)}
                className="text-left bg-white rounded-2xl border border-gray-200 p-5 hover:border-blue-200 hover:shadow-sm transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-300">
                <div className="flex items-start gap-3">
                  <Logo c={c} />
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-gray-900 truncate">{c.company.name || tx.unnamed}</p>
                    <p className="text-xs text-gray-500 truncate">{[c.company.industry, c.company.orgNumber].filter(Boolean).join(" · ") || "—"}</p>
                  </div>
                  {c.admin.status === "inactive" && (
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-gray-100 text-gray-500">{tx.inactive}</span>
                  )}
                </div>
                <div className="mt-4 flex items-center gap-2.5 min-w-0">
                  <Avatar src={c.admin.photo} name={adminName} />
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-gray-800 truncate">{adminName || c.admin.email}</p>
                    <p className="text-xs text-gray-500 truncate">{c.admin.jobTitle || c.admin.email}</p>
                  </div>
                </div>
                <div className="mt-4 pt-3 border-t border-gray-100 flex items-center gap-4 text-xs text-gray-500">
                  <span className="flex items-center gap-1"><Icon icon="tabler:user-star" className="w-3.5 h-3.5" />{c.stats.managers} {tx.managers.toLowerCase()}</span>
                  <span className="flex items-center gap-1"><Icon icon="tabler:users" className="w-3.5 h-3.5" />{c.stats.employees} {tx.employees.toLowerCase()}</span>
                  <span className="ml-auto">{formatDate(c.createdAt, lang)}</span>
                </div>
              </button>
            )
          })}
        </div>
      )}

      {open && <CompanyDrawer c={open} tx={tx} lang={lang} onClose={() => setOpen(null)} />}
    </div>
  )
}

function CompanyDrawer({ c, tx, lang, onClose }: { c: Company; tx: (typeof TX)["en"]; lang: "sv" | "en"; onClose: () => void }) {
  useEffect(() => {
    const h = (e: KeyboardEvent) => e.key === "Escape" && onClose()
    window.addEventListener("keydown", h)
    return () => window.removeEventListener("keydown", h)
  }, [onClose])

  const adminName = `${c.admin.firstName} ${c.admin.lastName}`.trim()
  const website = c.company.website && !/^https?:\/\//i.test(c.company.website) ? `https://${c.company.website}` : c.company.website
  const rows: [string, React.ReactNode][] = [
    [tx.orgNumber, c.company.orgNumber],
    [tx.industry, c.company.industry],
    [tx.size, c.company.size],
    [tx.email, c.company.email && <a href={`mailto:${c.company.email}`} className="text-blue-700 hover:underline">{c.company.email}</a>],
    [tx.phone, c.company.phone && <a href={`tel:${c.company.phone}`} className="text-blue-700 hover:underline">{c.company.phone}</a>],
    [tx.website, website && <a href={website} target="_blank" rel="noopener noreferrer" className="text-blue-700 hover:underline break-all">{c.company.website}</a>],
    [tx.address, c.company.address],
    [tx.since, formatDate(c.createdAt, lang)],
  ]

  return (
    <div className="fixed inset-0 z-[60] flex justify-end">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <aside role="dialog" aria-modal="true" aria-label={c.company.name}
        className="relative w-full max-w-md h-full bg-white shadow-2xl overflow-y-auto">
        <div className="sticky top-0 bg-white border-b border-gray-100 px-5 py-4 flex items-center gap-3 z-10">
          <Logo c={c} size={44} />
          <div className="min-w-0 flex-1">
            <p className="font-bold text-gray-900 truncate">{c.company.name || tx.unnamed}</p>
            <p className="text-xs text-gray-500">{c.stats.managers} {tx.managers.toLowerCase()} · {c.stats.employees} {tx.employees.toLowerCase()}</p>
          </div>
          <button onClick={onClose} aria-label={tx.close} className="w-9 h-9 rounded-lg flex items-center justify-center text-gray-400 hover:bg-gray-100">
            <Icon icon="tabler:x" className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-6">
          <section>
            <p className="text-[11px] font-semibold uppercase tracking-widest text-gray-400 mb-2">{tx.admin}</p>
            <div className="flex items-center gap-3 p-3 rounded-xl bg-gray-50">
              <Avatar src={c.admin.photo} name={adminName} size={44} />
              <div className="min-w-0">
                <p className="text-sm font-semibold text-gray-900 truncate">{adminName || "—"}</p>
                {c.admin.jobTitle && <p className="text-xs text-gray-500">{c.admin.jobTitle}</p>}
                <a href={`mailto:${c.admin.email}`} className="block text-xs text-blue-700 hover:underline truncate">{c.admin.email}</a>
                {c.admin.phone && <a href={`tel:${c.admin.phone}`} className="block text-xs text-blue-700 hover:underline">{c.admin.phone}</a>}
              </div>
            </div>
          </section>

          <section>
            <p className="text-[11px] font-semibold uppercase tracking-widest text-gray-400 mb-2">{tx.company}</p>
            <dl className="divide-y divide-gray-100 rounded-xl border border-gray-100">
              {rows.filter(([, v]) => !!v).map(([k, v]) => (
                <div key={k} className="flex gap-3 px-3 py-2.5 text-sm">
                  <dt className="w-28 flex-shrink-0 text-gray-500">{k}</dt>
                  <dd className="text-gray-800 min-w-0 break-words">{v}</dd>
                </div>
              ))}
            </dl>
          </section>

          <section>
            <p className="text-[11px] font-semibold uppercase tracking-widest text-gray-400 mb-2">{tx.managers} ({c.managers.length})</p>
            {c.managers.length === 0 ? (
              <p className="text-sm text-gray-400">{tx.noManagers}</p>
            ) : (
              <ul className="space-y-2">
                {c.managers.map((m) => (
                  <li key={m.id} className="flex items-center gap-3 p-2.5 rounded-xl border border-gray-100">
                    <Avatar src={null} name={m.name} />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-gray-800 truncate">{m.name}</p>
                      <p className="text-xs text-gray-500 truncate">{[m.jobTitle, m.email].filter(Boolean).join(" · ")}</p>
                    </div>
                    <span className="text-xs text-gray-400 flex items-center gap-1 flex-shrink-0">
                      <Icon icon="tabler:users" className="w-3.5 h-3.5" />{m.employees}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </aside>
    </div>
  )
}
