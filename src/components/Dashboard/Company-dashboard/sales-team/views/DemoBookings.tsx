"use client"
// ══════════════════════════════════════════════════════════════════════
// FILE LOCATION:  src/components/Dashboard/Company-dashboard/sales-team/views/DemoBookings.tsx   (NEW)
// WHAT IT DOES:   Sales team → Sales → Demo bookings: every "Book a demo" request.
//   Filter by status, open one to email / call the person, set the status
//   (New → Contacted → Meeting booked → Customer / Not interested), write notes,
//   book an interview, or turn it into a customer ("Create company admin", pre-filled).
//   GET /api/sales-team/demo-bookings · PATCH /api/sales-team/demo-bookings/:id
// ══════════════════════════════════════════════════════════════════════

import { useCallback, useEffect, useMemo, useState } from "react"
import { Icon } from "@iconify/react"
import clsx from "clsx"
import { useSalesTeamTranslations } from "@/utils/Salesteamtranslations"
import { useSalesTeam } from "../Salesteamcontext"
import { api, formatDate, initialsOf, notifySalesChanged, timeAgo, type DemoBooking, type DemoStatus } from "@/utils/salesTeamApi"

const NAVY = "rgb(5,22,80)"
const STATUSES: DemoStatus[] = ["new", "contacted", "meeting_booked", "won", "lost"]
const STATUS_STYLE: Record<DemoStatus, string> = {
  new: "bg-blue-50 text-blue-700 border-blue-200",
  contacted: "bg-amber-50 text-amber-700 border-amber-200",
  meeting_booked: "bg-violet-50 text-violet-700 border-violet-200",
  won: "bg-green-50 text-green-700 border-green-200",
  lost: "bg-gray-100 text-gray-500 border-gray-200",
}

const TX = {
  en: {
    title: "Demo bookings", subtitle: "People who booked a demo on the website.",
    all: "All", empty: "No demo bookings here.", failed: "Couldn't load the demo bookings.", retry: "Try again",
    status: { new: "New", contacted: "Contacted", meeting_booked: "Meeting booked", won: "Customer", lost: "Not interested" } as Record<DemoStatus, string>,
    email: "Email", phone: "Phone", role: "Role", language: "Language", received: "Received", handledBy: "Handled by",
    notes: "Internal notes", notesPh: "What did you talk about? Next step?", save: "Save notes", saved: "Saved",
    sendEmail: "Send email", call: "Call", createAdmin: "Create company admin", isCustomer: "Already a customer — account created.",
    bookInterview: "Book a meeting", close: "Close", saveFailed: "Couldn't save. Try again.",
    sv: "Swedish", en: "English",
  },
  sv: {
    title: "Demobokningar", subtitle: "Personer som har bokat en demo på webbplatsen.",
    all: "Alla", empty: "Inga demobokningar här.", failed: "Kunde inte ladda demobokningarna.", retry: "Försök igen",
    status: { new: "Ny", contacted: "Kontaktad", meeting_booked: "Möte bokat", won: "Kund", lost: "Inte intresserad" } as Record<DemoStatus, string>,
    email: "E-post", phone: "Telefon", role: "Roll", language: "Språk", received: "Inkom", handledBy: "Hanterad av",
    notes: "Interna anteckningar", notesPh: "Vad pratade ni om? Nästa steg?", save: "Spara anteckningar", saved: "Sparat",
    sendEmail: "Skicka mejl", call: "Ring", createAdmin: "Skapa företagsadmin", isCustomer: "Redan kund — konto skapat.",
    bookInterview: "Boka ett möte", close: "Stäng", saveFailed: "Kunde inte spara. Försök igen.",
    sv: "Svenska", en: "Engelska",
  },
}

export default function DemoBookings() {
  const { language } = useSalesTeamTranslations()
  const lang = language === "en" ? "en" : "sv"
  const tx = TX[lang]
  const { setView, createCompanyAdminFrom } = useSalesTeam()
  const [list, setList] = useState<DemoBooking[] | null>(null)
  const [error, setError] = useState(false)
  const [filter, setFilter] = useState<DemoStatus | "all">("all")
  const [openId, setOpenId] = useState<string | null>(null)

  const load = useCallback(() => {
    setError(false)
    api<{ data: DemoBooking[] }>("/api/sales-team/demo-bookings").then((r) => setList(r.data)).catch(() => setError(true))
  }, [])
  useEffect(load, [load])

  const counts = useMemo(() => {
    const c: Record<string, number> = { all: list?.length ?? 0 }
    for (const b of list ?? []) c[b.status] = (c[b.status] ?? 0) + 1
    return c
  }, [list])
  const shown = (list ?? []).filter((b) => filter === "all" || b.status === filter)
  const open = list?.find((b) => b.id === openId) ?? null

  const replace = (b: DemoBooking) => {
    setList((l) => (l ? l.map((x) => (x.id === b.id ? b : x)) : l))
    notifySalesChanged()
  }

  return (
    <div className="max-w-6xl mx-auto space-y-5">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold text-gray-800">{tx.title}</h1>
        <p className="text-sm text-gray-500">{tx.subtitle}</p>
      </div>

      <div className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1">
        {(["all", ...STATUSES] as const).map((s) => (
          <button key={s} onClick={() => setFilter(s)}
            className={clsx("flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-medium whitespace-nowrap transition-colors",
              filter === s ? "text-white border-transparent" : "bg-white text-gray-600 border-gray-200 hover:bg-gray-50")}
            style={filter === s ? { backgroundColor: NAVY } : undefined}>
            {s === "all" ? tx.all : tx.status[s]}
            <span className={clsx("min-w-[18px] px-1 rounded-full text-[10px]", filter === s ? "bg-white/20" : "bg-gray-100")}>{counts[s] ?? 0}</span>
          </button>
        ))}
      </div>

      {error ? (
        <div className="bg-white rounded-2xl border border-gray-200 p-8 text-center">
          <p className="text-sm text-gray-500 mb-3">{tx.failed}</p>
          <button onClick={load} className="px-4 py-2 rounded-lg text-sm text-white" style={{ backgroundColor: NAVY }}>{tx.retry}</button>
        </div>
      ) : !list ? (
        <div className="space-y-2">{[0, 1, 2].map((i) => <div key={i} className="h-16 bg-white rounded-2xl border border-gray-200 animate-pulse" />)}</div>
      ) : shown.length === 0 ? (
        <div className="bg-white rounded-2xl border border-gray-200 p-10 text-center text-sm text-gray-500">
          <Icon icon="tabler:calendar-off" className="w-8 h-8 text-gray-300 mx-auto mb-2" />{tx.empty}
        </div>
      ) : (
        <ul className="bg-white rounded-2xl border border-gray-200 divide-y divide-gray-100 overflow-hidden">
          {shown.map((b) => {
            const name = `${b.firstName} ${b.lastName}`.trim()
            return (
              <li key={b.id}>
                <button onClick={() => setOpenId(b.id)} className="w-full text-left flex items-center gap-3 px-4 py-3.5 hover:bg-gray-50 focus:outline-none focus-visible:bg-blue-50">
                  <div className="w-10 h-10 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0" style={{ backgroundColor: "rgb(239,246,255)", color: NAVY }}>
                    {initialsOf(name)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-gray-900 truncate">
                      {name}{b.status === "new" && <span className="ml-2 inline-block w-2 h-2 rounded-full bg-blue-500 align-middle" />}
                    </p>
                    <p className="text-xs text-gray-500 truncate">{[b.role, b.email].filter(Boolean).join(" · ")}</p>
                  </div>
                  <span className={clsx("hidden sm:inline-block text-[11px] font-semibold px-2 py-0.5 rounded-full border", STATUS_STYLE[b.status])}>{tx.status[b.status]}</span>
                  <span className="text-xs text-gray-400 whitespace-nowrap">{timeAgo(b.createdAt, lang)}</span>
                </button>
              </li>
            )
          })}
        </ul>
      )}

      {open && (
        <BookingDrawer b={open} tx={tx} lang={lang} onClose={() => setOpenId(null)} onSaved={replace}
          onCreateAdmin={() => createCompanyAdminFrom({
            firstName: open.firstName, lastName: open.lastName, email: open.email, phone: open.phone,
            jobTitle: open.role, language: open.language, demoBookingId: open.id,
          })}
          onBookInterview={() => setView("interviews")} />
      )}
    </div>
  )
}

function BookingDrawer({ b, tx, lang, onClose, onSaved, onCreateAdmin, onBookInterview }: {
  b: DemoBooking; tx: (typeof TX)["en"]; lang: "sv" | "en"
  onClose: () => void; onSaved: (b: DemoBooking) => void; onCreateAdmin: () => void; onBookInterview: () => void
}) {
  const [notes, setNotes] = useState(b.notes)
  const [busy, setBusy] = useState(false)
  const [flash, setFlash] = useState("")
  const [err, setErr] = useState("")
  const name = `${b.firstName} ${b.lastName}`.trim()

  useEffect(() => setNotes(b.notes), [b.id, b.notes])
  useEffect(() => {
    const h = (e: KeyboardEvent) => e.key === "Escape" && onClose()
    window.addEventListener("keydown", h)
    return () => window.removeEventListener("keydown", h)
  }, [onClose])

  const patch = async (data: Record<string, unknown>, okText?: string) => {
    setBusy(true)
    setErr("")
    try {
      const r = await api<{ data: DemoBooking }>(`/api/sales-team/demo-bookings/${b.id}`, { method: "PATCH", body: JSON.stringify(data) })
      onSaved(r.data)
      if (okText) { setFlash(okText); setTimeout(() => setFlash(""), 1500) }
    } catch {
      setErr(tx.saveFailed)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="fixed inset-0 z-[60] flex justify-end">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <aside role="dialog" aria-modal="true" aria-label={name} className="relative w-full max-w-md h-full bg-white shadow-2xl overflow-y-auto">
        <div className="sticky top-0 bg-white border-b border-gray-100 px-5 py-4 flex items-center gap-3 z-10">
          <div className="w-11 h-11 rounded-full flex items-center justify-center text-sm font-bold text-white flex-shrink-0" style={{ backgroundColor: NAVY }}>{initialsOf(name)}</div>
          <div className="min-w-0 flex-1">
            <p className="font-bold text-gray-900 truncate">{name}</p>
            <p className="text-xs text-gray-500 truncate">{b.role}</p>
          </div>
          <button onClick={onClose} aria-label={tx.close} className="w-9 h-9 rounded-lg flex items-center justify-center text-gray-400 hover:bg-gray-100">
            <Icon icon="tabler:x" className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-5">
          <div className="grid grid-cols-2 gap-2">
            <a href={`mailto:${b.email}`} className="flex items-center justify-center gap-2 py-2.5 rounded-xl border border-gray-200 text-sm font-medium text-gray-700 hover:bg-gray-50">
              <Icon icon="tabler:mail" className="w-4 h-4" />{tx.sendEmail}
            </a>
            {b.phone ? (
              <a href={`tel:${b.phone}`} className="flex items-center justify-center gap-2 py-2.5 rounded-xl border border-gray-200 text-sm font-medium text-gray-700 hover:bg-gray-50">
                <Icon icon="tabler:phone" className="w-4 h-4" />{tx.call}
              </a>
            ) : <span />}
          </div>

          <dl className="divide-y divide-gray-100 rounded-xl border border-gray-100 text-sm">
            {([
              [tx.email, b.email],
              [tx.phone, b.phone],
              [tx.role, b.role],
              [tx.language, b.language === "en" ? tx.en : tx.sv],
              [tx.received, formatDate(b.createdAt, lang, true)],
              [tx.handledBy, b.handledBy],
            ] as [string, string][]).filter(([, v]) => v).map(([k, v]) => (
              <div key={k} className="flex gap-3 px-3 py-2.5">
                <dt className="w-28 flex-shrink-0 text-gray-500">{k}</dt>
                <dd className="text-gray-800 min-w-0 break-words">{v}</dd>
              </div>
            ))}
          </dl>

          <div>
            <p className="text-[11px] font-semibold uppercase tracking-widest text-gray-400 mb-2">Status</p>
            <div className="flex flex-wrap gap-2">
              {STATUSES.map((s) => (
                <button key={s} disabled={busy} onClick={() => s !== b.status && patch({ status: s })}
                  className={clsx("px-3 py-1.5 rounded-full border text-xs font-semibold transition-all disabled:opacity-60",
                    b.status === s ? STATUS_STYLE[s] + " ring-2 ring-offset-1 ring-blue-200" : "bg-white text-gray-500 border-gray-200 hover:bg-gray-50")}>
                  {tx.status[s]}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-widest text-gray-400 mb-2" htmlFor="demo-notes">{tx.notes}</label>
            <textarea id="demo-notes" rows={5} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder={tx.notesPh}
              className="w-full px-3 py-2.5 rounded-xl border border-gray-200 text-base sm:text-sm outline-none focus:ring-2 focus:ring-blue-100 resize-none" />
            <div className="mt-2 flex items-center justify-end gap-3">
              {flash && <span className="text-xs text-green-600 flex items-center gap-1"><Icon icon="tabler:check" className="w-3.5 h-3.5" />{flash}</span>}
              <button disabled={busy || notes === b.notes} onClick={() => patch({ notes }, tx.saved)}
                className="px-4 py-2 rounded-xl text-white text-sm font-semibold disabled:opacity-40" style={{ backgroundColor: NAVY }}>
                {tx.save}
              </button>
            </div>
            {err && <p className="mt-2 text-xs text-red-600">{err}</p>}
          </div>

          <div className="pt-4 border-t border-gray-100 space-y-2">
            {b.companyAdminId ? (
              <p className="flex items-center gap-2 text-sm text-green-700"><Icon icon="tabler:circle-check-filled" className="w-4 h-4" />{tx.isCustomer}</p>
            ) : (
              <button onClick={onCreateAdmin} className="w-full flex items-center justify-center gap-2 py-3 rounded-xl text-white text-sm font-semibold" style={{ backgroundColor: NAVY }}>
                <Icon icon="tabler:building-plus" className="w-4 h-4" />{tx.createAdmin}
              </button>
            )}
            <button onClick={onBookInterview} className="w-full flex items-center justify-center gap-2 py-3 rounded-xl border border-gray-200 text-sm font-semibold text-gray-700 hover:bg-gray-50">
              <Icon icon="tabler:calendar-plus" className="w-4 h-4" />{tx.bookInterview}
            </button>
          </div>
        </div>
      </aside>
    </div>
  )
}
