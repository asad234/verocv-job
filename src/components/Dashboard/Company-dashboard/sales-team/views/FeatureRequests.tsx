"use client"
// ══════════════════════════════════════════════════════════════════════
// FILE LOCATION:  src/components/Dashboard/Company-dashboard/sales-team/views/FeatureRequests.tsx   (NEW)
// WHAT IT DOES:   Sales team → Feature requests: what companies ask VeroCV to build.
//   Filter by status · open one to set status and priority, take it ("Assign to me"),
//   keep internal notes, and talk with the person who asked: a reply is emailed to
//   them (their answer comes back to your inbox), or added as an internal comment.
//   GET /api/sales-team/feature-requests · PATCH …/:id · POST …/:id/reply
// ══════════════════════════════════════════════════════════════════════

import { useCallback, useEffect, useMemo, useState } from "react"
import { Icon } from "@iconify/react"
import clsx from "clsx"
import { useSession } from "next-auth/react"
import { useSalesTeamTranslations } from "@/utils/Salesteamtranslations"
import { api, formatDate, notifySalesChanged, timeAgo, type FeatureRequest, type FrPriority, type FrStatus } from "@/utils/salesTeamApi"

const NAVY = "rgb(5,22,80)"
const STATUSES: FrStatus[] = ["new", "reviewing", "planned", "in_progress", "done", "declined"]
const PRIORITIES: FrPriority[] = ["low", "normal", "high"]
const STATUS_STYLE: Record<FrStatus, string> = {
  new: "bg-blue-50 text-blue-700 border-blue-200",
  reviewing: "bg-amber-50 text-amber-700 border-amber-200",
  planned: "bg-violet-50 text-violet-700 border-violet-200",
  in_progress: "bg-indigo-50 text-indigo-700 border-indigo-200",
  done: "bg-green-50 text-green-700 border-green-200",
  declined: "bg-gray-100 text-gray-500 border-gray-200",
}
const PRIORITY_ICON: Record<FrPriority, { icon: string; cls: string }> = {
  low: { icon: "tabler:chevron-down", cls: "text-gray-400" },
  normal: { icon: "tabler:equal", cls: "text-gray-500" },
  high: { icon: "tabler:chevrons-up", cls: "text-red-500" },
}

const TX = {
  en: {
    title: "Feature requests", subtitle: "Ideas and wishes from the companies using VeroCV.",
    all: "All", empty: "No feature requests here.", failed: "Couldn't load the feature requests.", retry: "Try again",
    status: { new: "New", reviewing: "Reviewing", planned: "Planned", in_progress: "In progress", done: "Done", declined: "Declined" } as Record<FrStatus, string>,
    priority: { low: "Low", normal: "Normal", high: "High" } as Record<FrPriority, string>,
    priorityLabel: "Priority", from: "From", company: "Company", email: "Email", contact: "Contact (form)", rating: "Experience",
    received: "Received", assigned: "Owner", assignMe: "Assign to me", unassign: "Remove me", nobody: "Nobody yet",
    notes: "Internal notes", notesPh: "Effort, decisions, links…", saveNotes: "Save notes", saved: "Saved",
    conversation: "Conversation", noMessages: "No messages yet. Reply to start the conversation.",
    replyPh: "Write to the person who asked — e.g. a question, a suggestion or what you'll do…",
    sendEmail: "Send by email", internal: "Internal comment", emailedTag: "Emailed", internalTag: "Internal",
    noEmail: "No email address — only internal comments.", sendFailed: "Couldn't send. Try again.", saveFailed: "Couldn't save. Try again.",
    close: "Close", roles: { "client-admin": "Company admin", "client-manager": "Manager", client: "User", "sales-team": "Sales team", admin: "Admin" } as Record<string, string>,
  },
  sv: {
    title: "Funktionsönskemål", subtitle: "Idéer och önskemål från företagen som använder VeroCV.",
    all: "Alla", empty: "Inga önskemål här.", failed: "Kunde inte ladda önskemålen.", retry: "Försök igen",
    status: { new: "Ny", reviewing: "Granskas", planned: "Planerad", in_progress: "Pågår", done: "Klar", declined: "Avböjd" } as Record<FrStatus, string>,
    priority: { low: "Låg", normal: "Normal", high: "Hög" } as Record<FrPriority, string>,
    priorityLabel: "Prioritet", from: "Från", company: "Företag", email: "E-post", contact: "Kontakt (formulär)", rating: "Upplevelse",
    received: "Inkom", assigned: "Ansvarig", assignMe: "Ta ansvar", unassign: "Släpp", nobody: "Ingen än",
    notes: "Interna anteckningar", notesPh: "Insats, beslut, länkar…", saveNotes: "Spara anteckningar", saved: "Sparat",
    conversation: "Konversation", noMessages: "Inga meddelanden än. Svara för att starta konversationen.",
    replyPh: "Skriv till personen som frågade — t.ex. en fråga, ett förslag eller vad ni ska göra…",
    sendEmail: "Skicka som mejl", internal: "Intern kommentar", emailedTag: "Mejlat", internalTag: "Internt",
    noEmail: "Ingen e-postadress — bara interna kommentarer.", sendFailed: "Kunde inte skicka. Försök igen.", saveFailed: "Kunde inte spara. Försök igen.",
    close: "Stäng", roles: { "client-admin": "Företagsadmin", "client-manager": "Chef", client: "Användare", "sales-team": "Säljteam", admin: "Admin" } as Record<string, string>,
  },
}

export default function FeatureRequests() {
  const { language } = useSalesTeamTranslations()
  const lang = language === "en" ? "en" : "sv"
  const tx = TX[lang]
  const [list, setList] = useState<FeatureRequest[] | null>(null)
  const [error, setError] = useState(false)
  const [filter, setFilter] = useState<FrStatus | "all">("all")
  const [openId, setOpenId] = useState<string | null>(null)

  const load = useCallback(() => {
    setError(false)
    api<{ data: FeatureRequest[] }>("/api/sales-team/feature-requests").then((r) => setList(r.data)).catch(() => setError(true))
  }, [])
  useEffect(load, [load])

  const counts = useMemo(() => {
    const c: Record<string, number> = { all: list?.length ?? 0 }
    for (const f of list ?? []) c[f.status] = (c[f.status] ?? 0) + 1
    return c
  }, [list])
  const shown = (list ?? []).filter((f) => filter === "all" || f.status === filter)
  const open = list?.find((f) => f.id === openId) ?? null
  const replace = (f: FeatureRequest) => {
    setList((l) => (l ? l.map((x) => (x.id === f.id ? f : x)) : l))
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
        <div className="space-y-2">{[0, 1, 2].map((i) => <div key={i} className="h-20 bg-white rounded-2xl border border-gray-200 animate-pulse" />)}</div>
      ) : shown.length === 0 ? (
        <div className="bg-white rounded-2xl border border-gray-200 p-10 text-center text-sm text-gray-500">
          <Icon icon="tabler:bulb-off" className="w-8 h-8 text-gray-300 mx-auto mb-2" />{tx.empty}
        </div>
      ) : (
        <ul className="bg-white rounded-2xl border border-gray-200 divide-y divide-gray-100 overflow-hidden">
          {shown.map((f) => (
            <li key={f.id}>
              <button onClick={() => setOpenId(f.id)} className="w-full text-left flex items-start gap-3 px-4 py-3.5 hover:bg-gray-50 focus:outline-none focus-visible:bg-blue-50">
                <Icon icon={PRIORITY_ICON[f.priority].icon} className={clsx("w-4 h-4 mt-1 flex-shrink-0", PRIORITY_ICON[f.priority].cls)} aria-label={tx.priority[f.priority]} />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-gray-900 truncate">
                    {f.featureName}{f.status === "new" && <span className="ml-2 inline-block w-2 h-2 rounded-full bg-blue-500 align-middle" />}
                  </p>
                  <p className="text-xs text-gray-500 line-clamp-1">{f.featureDescription}</p>
                  <p className="text-[11px] text-gray-400 mt-0.5 truncate">
                    {[f.companyName, f.submitterName].filter(Boolean).join(" · ") || "—"}
                    {f.messages.length > 0 && <> · <Icon icon="tabler:message" className="inline w-3 h-3" /> {f.messages.length}</>}
                  </p>
                </div>
                <div className="flex flex-col items-end gap-1 flex-shrink-0">
                  <span className={clsx("text-[11px] font-semibold px-2 py-0.5 rounded-full border", STATUS_STYLE[f.status])}>{tx.status[f.status]}</span>
                  <span className="text-[11px] text-gray-400 whitespace-nowrap">{timeAgo(f.createdAt, lang)}</span>
                </div>
              </button>
            </li>
          ))}
        </ul>
      )}

      {open && <RequestDrawer f={open} tx={tx} lang={lang} onClose={() => setOpenId(null)} onSaved={replace} />}
    </div>
  )
}

function RequestDrawer({ f, tx, lang, onClose, onSaved }: {
  f: FeatureRequest; tx: (typeof TX)["en"]; lang: "sv" | "en"; onClose: () => void; onSaved: (f: FeatureRequest) => void
}) {
  const { data: session } = useSession()
  const myId = String((session?.user as { id?: string } | undefined)?.id ?? "")
  const [notes, setNotes] = useState(f.internalNotes)
  const [reply, setReply] = useState("")
  const [busy, setBusy] = useState(false)
  const [flash, setFlash] = useState("")
  const [err, setErr] = useState("")
  const canEmail = [f.submitterEmail, f.contactInfo].some((v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()))

  useEffect(() => setNotes(f.internalNotes), [f.id, f.internalNotes])
  useEffect(() => {
    const h = (e: KeyboardEvent) => e.key === "Escape" && onClose()
    window.addEventListener("keydown", h)
    return () => window.removeEventListener("keydown", h)
  }, [onClose])

  const run = async (fn: () => Promise<{ data: FeatureRequest }>, failText: string, okText?: string) => {
    setBusy(true)
    setErr("")
    try {
      const r = await fn()
      onSaved(r.data)
      if (okText) { setFlash(okText); setTimeout(() => setFlash(""), 1500) }
      return true
    } catch (e) {
      setErr((e as Error).message || failText)
      return false
    } finally {
      setBusy(false)
    }
  }
  const patch = (data: Record<string, unknown>, ok?: string) =>
    run(() => api(`/api/sales-team/feature-requests/${f.id}`, { method: "PATCH", body: JSON.stringify(data) }), tx.saveFailed, ok)
  const send = async (emailRequester: boolean) => {
    if (!reply.trim()) return
    const ok = await run(
      () => api(`/api/sales-team/feature-requests/${f.id}/reply`, { method: "POST", body: JSON.stringify({ body: reply, emailRequester }) }),
      tx.sendFailed,
    )
    if (ok) setReply("")
  }

  const info: [string, string][] = [
    [tx.from, [f.submitterName, tx.roles[f.submitterRole] ?? f.submitterRole].filter(Boolean).join(" · ")],
    [tx.company, f.companyName],
    [tx.email, f.submitterEmail],
    [tx.contact, f.contactInfo],
    [tx.rating, f.experienceRating ? `${f.experienceRating} / 5` : ""],
    [tx.received, formatDate(f.createdAt, lang, true)],
  ]

  return (
    <div className="fixed inset-0 z-[60] flex justify-end">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <aside role="dialog" aria-modal="true" aria-label={f.featureName} className="relative w-full max-w-lg h-full bg-white shadow-2xl overflow-y-auto">
        <div className="sticky top-0 bg-white border-b border-gray-100 px-5 py-4 flex items-start gap-3 z-10">
          <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0" style={{ backgroundColor: "rgb(239,246,255)" }}>
            <Icon icon="tabler:bulb" className="w-5 h-5" style={{ color: NAVY }} />
          </div>
          <div className="min-w-0 flex-1">
            <p className="font-bold text-gray-900 break-words">{f.featureName}</p>
            <span className={clsx("inline-block mt-1 text-[11px] font-semibold px-2 py-0.5 rounded-full border", STATUS_STYLE[f.status])}>{tx.status[f.status]}</span>
          </div>
          <button onClick={onClose} aria-label={tx.close} className="w-9 h-9 rounded-lg flex items-center justify-center text-gray-400 hover:bg-gray-100">
            <Icon icon="tabler:x" className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-6">
          <p className="text-sm text-gray-700 whitespace-pre-wrap break-words p-3 rounded-xl bg-gray-50 border border-gray-100">{f.featureDescription}</p>

          <dl className="divide-y divide-gray-100 rounded-xl border border-gray-100 text-sm">
            {info.filter(([, v]) => v).map(([k, v]) => (
              <div key={k} className="flex gap-3 px-3 py-2.5">
                <dt className="w-32 flex-shrink-0 text-gray-500">{k}</dt>
                <dd className="text-gray-800 min-w-0 break-words">{v}</dd>
              </div>
            ))}
          </dl>

          {/* Status / priority / owner */}
          <div className="space-y-4">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-widest text-gray-400 mb-2">Status</p>
              <div className="flex flex-wrap gap-2">
                {STATUSES.map((s) => (
                  <button key={s} disabled={busy} onClick={() => s !== f.status && patch({ status: s })}
                    className={clsx("px-3 py-1.5 rounded-full border text-xs font-semibold transition-all disabled:opacity-60",
                      f.status === s ? STATUS_STYLE[s] + " ring-2 ring-offset-1 ring-blue-200" : "bg-white text-gray-500 border-gray-200 hover:bg-gray-50")}>
                    {tx.status[s]}
                  </button>
                ))}
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-widest text-gray-400 mb-2">{tx.priorityLabel}</p>
                <div className="flex gap-1 p-1 bg-gray-100 rounded-xl">
                  {PRIORITIES.map((p) => (
                    <button key={p} disabled={busy} onClick={() => p !== f.priority && patch({ priority: p })}
                      className={clsx("flex-1 py-1.5 rounded-lg text-xs font-medium flex items-center justify-center gap-1",
                        f.priority === p ? "bg-white shadow text-gray-900" : "text-gray-500 hover:text-gray-700")}>
                      <Icon icon={PRIORITY_ICON[p].icon} className={clsx("w-3.5 h-3.5", PRIORITY_ICON[p].cls)} />{tx.priority[p]}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-widest text-gray-400 mb-2">{tx.assigned}</p>
                <div className="flex items-center gap-2">
                  <span className="text-sm text-gray-700 truncate flex-1">{f.assignedTo || tx.nobody}</span>
                  {f.assignedToId === myId ? (
                    <button disabled={busy} onClick={() => patch({ assignToMe: false })} className="px-3 py-1.5 rounded-lg border border-gray-200 text-xs font-medium text-gray-600 hover:bg-gray-50">{tx.unassign}</button>
                  ) : (
                    <button disabled={busy} onClick={() => patch({ assignToMe: true })} className="px-3 py-1.5 rounded-lg text-xs font-semibold text-white" style={{ backgroundColor: NAVY }}>{tx.assignMe}</button>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Conversation */}
          <section>
            <p className="text-[11px] font-semibold uppercase tracking-widest text-gray-400 mb-2">{tx.conversation}</p>
            {f.messages.length === 0 ? (
              <p className="text-sm text-gray-400">{tx.noMessages}</p>
            ) : (
              <ul className="space-y-2.5">
                {f.messages.map((m, i) => (
                  <li key={m.id || i} className={clsx("rounded-xl p-3 border", m.emailed ? "bg-blue-50/60 border-blue-100" : "bg-amber-50/60 border-amber-100")}>
                    <div className="flex items-center gap-2 mb-1 text-[11px]">
                      <span className="font-semibold text-gray-800">{m.authorName || "—"}</span>
                      <span className={clsx("px-1.5 py-0.5 rounded font-semibold", m.emailed ? "bg-blue-100 text-blue-700" : "bg-amber-100 text-amber-700")}>
                        {m.emailed ? tx.emailedTag : tx.internalTag}
                      </span>
                      <span className="ml-auto text-gray-400">{formatDate(m.sentAt, lang, true)}</span>
                    </div>
                    <p className="text-sm text-gray-700 whitespace-pre-wrap break-words">{m.body}</p>
                  </li>
                ))}
              </ul>
            )}
            <textarea rows={4} value={reply} onChange={(e) => setReply(e.target.value)} placeholder={tx.replyPh}
              className="mt-3 w-full px-3 py-2.5 rounded-xl border border-gray-200 text-base sm:text-sm outline-none focus:ring-2 focus:ring-blue-100 resize-none" />
            {!canEmail && <p className="text-xs text-gray-400 mt-1">{tx.noEmail}</p>}
            <div className="mt-2 flex flex-col-reverse sm:flex-row sm:justify-end gap-2">
              <button disabled={busy || !reply.trim()} onClick={() => send(false)}
                className="flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl border border-gray-200 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-40">
                <Icon icon="tabler:note" className="w-4 h-4" />{tx.internal}
              </button>
              <button disabled={busy || !reply.trim() || !canEmail} onClick={() => send(true)}
                className="flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-white text-sm font-semibold disabled:opacity-40" style={{ backgroundColor: NAVY }}>
                <Icon icon={busy ? "tabler:loader-2" : "tabler:send"} className={clsx("w-4 h-4", busy && "animate-spin")} />{tx.sendEmail}
              </button>
            </div>
          </section>

          {/* Internal notes */}
          <section>
            <label htmlFor="fr-notes" className="block text-[11px] font-semibold uppercase tracking-widest text-gray-400 mb-2">{tx.notes}</label>
            <textarea id="fr-notes" rows={4} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder={tx.notesPh}
              className="w-full px-3 py-2.5 rounded-xl border border-gray-200 text-base sm:text-sm outline-none focus:ring-2 focus:ring-blue-100 resize-none" />
            <div className="mt-2 flex items-center justify-end gap-3">
              {flash && <span className="text-xs text-green-600 flex items-center gap-1"><Icon icon="tabler:check" className="w-3.5 h-3.5" />{flash}</span>}
              <button disabled={busy || notes === f.internalNotes} onClick={() => patch({ internalNotes: notes }, tx.saved)}
                className="px-4 py-2 rounded-xl text-white text-sm font-semibold disabled:opacity-40" style={{ backgroundColor: NAVY }}>
                {tx.saveNotes}
              </button>
            </div>
          </section>

          {err && <p role="alert" className="text-sm text-red-600">{err}</p>}
        </div>
      </aside>
    </div>
  )
}
