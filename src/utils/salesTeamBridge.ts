"use client"
// ══════════════════════════════════════════════════════════════════════
// FILE LOCATION:  src/utils/salesTeamBridge.ts   (NEW — client only)
// WHAT IT DOES:   Lets the sales team use the manager's interview page (ManagerInterviews,
//                 booking page, detail drawer, Google Calendar) WITHOUT changing it —
//                 the same trick as adminContractsBridge.ts for business admins.
//   Inside /companies/company-dashboard/sales-team only:
//     /api/company/managers/interviews/…          → /api/sales-team/interviews/…
//     /api/company/managers/google                → /api/sales-team/google  (connect + callback stay shared)
//     /api/company/managers/employees             → /api/sales-team/interview-candidates  (picker = company admins)
//     /api/company/managers/employees/:id/hr-info → /api/sales-team/interview-candidates/:id/hr-info
//     /api/company/managers/delegations/team, /my-interviews → empty
// ══════════════════════════════════════════════════════════════════════

export const SALES_DASHBOARD_PATH = "/companies/company-dashboard/sales-team"

const RULES: [RegExp, string][] = [
  [/^\/api\/company\/managers\/interviews(?=$|[/?#])/, "/api/sales-team/interviews"],
  [/^\/api\/company\/managers\/google(?=$|[?#])/, "/api/sales-team/google"],
  [/^\/api\/company\/managers\/employees\/([^/?#]+)\/hr-info(?=$|[?#])/, "/api/sales-team/interview-candidates/$1/hr-info"],
  [/^\/api\/company\/managers\/employees(?=$|[?#])/, "/api/sales-team/interview-candidates"],
]
const EMPTY: [RegExp, unknown][] = [
  [/^\/api\/company\/managers\/delegations\/team(?=$|[?#])/, { owners: [], employees: [] }],
  [/^\/api\/company\/managers\/my-interviews(?=$|[?#])/, { data: [] }],
]

const inSalesDashboard = () => typeof window !== "undefined" && window.location.pathname.startsWith(SALES_DASHBOARD_PATH)

function pathOf(url: string): string | null {
  if (url.startsWith("/")) return url
  try {
    const u = new URL(url)
    return u.origin === window.location.origin ? u.pathname + u.search + u.hash : null
  } catch {
    return null
  }
}

export function toSalesUrl(url: string): string | null {
  const path = pathOf(url)
  if (!path) return null
  for (const [re, target] of RULES) if (re.test(path)) return path.replace(re, target)
  return null
}

let installed = false

/** Idempotent. Call once, before the interview page mounts (module load is fine). */
export function installSalesTeamBridge() {
  if (installed || typeof window === "undefined") return
  installed = true
  const original = window.fetch.bind(window)
  window.fetch = (input: RequestInfo | URL, init?: RequestInit) => {
    if (!inSalesDashboard()) return original(input, init)
    const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url
    const path = pathOf(url)
    const empty = path ? EMPTY.find(([re]) => re.test(path)) : undefined
    if (empty) {
      return Promise.resolve(new Response(JSON.stringify(empty[1]), { status: 200, headers: { "Content-Type": "application/json" } }))
    }
    const target = toSalesUrl(url)
    if (!target) return original(input, init)
    return input instanceof Request ? original(new Request(target, input), init) : original(target, init)
  }
}
