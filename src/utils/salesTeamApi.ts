"use client"
// ══════════════════════════════════════════════════════════════════════
// FILE LOCATION:  src/utils/salesTeamApi.ts   (NEW — client only)
// Small helpers for the sales-team pages: JSON requests, the summary numbers
// (Home + sidebar badges), shared types and date formatting.
// ══════════════════════════════════════════════════════════════════════

import { useCallback, useEffect, useState } from "react"

export const SALES_CHANGED = "salesTeamDataChanged"
/** Call after saving something, so badges and the Home numbers refresh. */
export const notifySalesChanged = () => window.dispatchEvent(new Event(SALES_CHANGED))

export async function api<T = any>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    credentials: "include",
    cache: "no-store",
    ...init,
    headers: { ...(init?.body ? { "Content-Type": "application/json" } : {}), ...(init?.headers ?? {}) },
  })
  const body = await res.json().catch(() => ({}))
  if (!res.ok) {
    const err = new Error(body?.message || `Request failed (${res.status})`) as Error & { status?: number; data?: any }
    err.status = res.status
    err.data = body
    throw err
  }
  return body as T
}

export interface SalesSummary {
  newDemoBookings: number
  newFeatureRequests: number
  companies: number
  upcomingInterviews: number
}

/** The summary, refreshed every 60 s and after notifySalesChanged(). */
export function useSalesSummary() {
  const [data, setData] = useState<SalesSummary | null>(null)
  const load = useCallback(() => {
    api<SalesSummary>("/api/sales-team/summary").then(setData).catch(() => { /* keep the old numbers */ })
  }, [])
  useEffect(() => {
    load()
    const t = window.setInterval(load, 60_000)
    window.addEventListener(SALES_CHANGED, load)
    return () => {
      window.clearInterval(t)
      window.removeEventListener(SALES_CHANGED, load)
    }
  }, [load])
  return data
}

export interface Company {
  adminId: string
  company: { name: string; orgNumber: string; industry: string; size: string; email: string; phone: string; website: string; address: string; logo: string | null }
  admin: { firstName: string; lastName: string; jobTitle: string; email: string; phone: string; photo: string | null; status: string }
  stats: { managers: number; employees: number }
  managers: { id: string; name: string; email: string; jobTitle: string; employees: number }[]
  createdAt: string | null
}

export type DemoStatus = "new" | "contacted" | "meeting_booked" | "won" | "lost"
export interface DemoBooking {
  id: string
  firstName: string
  lastName: string
  email: string
  phone: string
  role: string
  language: "sv" | "en"
  status: DemoStatus
  notes: string
  handledBy: string
  companyAdminId: string | null
  createdAt: string
  updatedAt: string
}

export type FrStatus = "new" | "reviewing" | "planned" | "in_progress" | "done" | "declined"
export type FrPriority = "low" | "normal" | "high"
export interface FeatureRequest {
  id: string
  featureName: string
  featureDescription: string
  experienceRating: string
  contactInfo: string
  submitterName: string
  submitterEmail: string
  submitterRole: string
  companyName: string
  status: FrStatus
  priority: FrPriority
  assignedTo: string
  assignedToId: string | null
  internalNotes: string
  messages: { id: string; authorName: string; body: string; emailed: boolean; sentAt: string | null }[]
  createdAt: string
  updatedAt: string
}

export function formatDate(iso: string | null | undefined, lang: "sv" | "en", withTime = false) {
  if (!iso) return "—"
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return "—"
  return d.toLocaleString(lang === "en" ? "en-GB" : "sv-SE", {
    day: "numeric", month: "short", year: "numeric",
    ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}),
  })
}

/** "2 h ago" / "3 days ago" style. */
export function timeAgo(iso: string | null | undefined, lang: "sv" | "en") {
  if (!iso) return ""
  const diff = Date.now() - new Date(iso).getTime()
  const rtf = new Intl.RelativeTimeFormat(lang === "en" ? "en" : "sv", { numeric: "auto" })
  const min = Math.round(diff / 60_000)
  if (Math.abs(min) < 60) return rtf.format(-min, "minute")
  const h = Math.round(min / 60)
  if (Math.abs(h) < 24) return rtf.format(-h, "hour")
  const d = Math.round(h / 24)
  if (Math.abs(d) < 30) return rtf.format(-d, "day")
  return formatDate(iso, lang)
}

export const initialsOf = (name: string) =>
  name.trim().split(/\s+/).map((p) => p[0] ?? "").join("").toUpperCase().slice(0, 2) || "?"
