"use client"
// ══════════════════════════════════════════════════════════════════════
// FILE LOCATION:  src/components/Dashboard/Company-dashboard/sales-team/views/CreateCompanyAdmin.tsx   (NEW)
// WHAT IT DOES:   Sales team → Companies → Create company admin.
//   Same flow as "Create manager": company details, the admin (CEO / contact person),
//   login email + password (generate / copy), and the "Your VeroCV login details"
//   email (Resend) with a live preview. Opened from a demo booking it's pre-filled,
//   and the booking is marked "Customer (won)" when the account is created.
//   POST /api/sales-team/create-company-admin
// ══════════════════════════════════════════════════════════════════════

import { useEffect, useMemo, useState } from "react"
import type React from "react"
import { Icon } from "@iconify/react"
import { useSalesTeamTranslations } from "@/utils/Salesteamtranslations"
import { useSalesTeam } from "../Salesteamcontext"
import PhoneInput from "@/components/shared/PhoneInput"
import { isValidPhone } from "@/utils/phone"
import { notifySalesChanged } from "@/utils/salesTeamApi"

const NAVY = "rgb(5,22,80)"
type Lang = "sv" | "en"

const SIZES = ["1–10", "11–50", "51–200", "201–500", "500+"]

const TX = {
  en: {
    title: "Create company admin",
    subtitle: "Set up a new customer: the company and its admin account.",
    fromBooking: "Filled in from a demo booking — it's marked as Customer (won) when you create the account.",
    s1: "Company", s1d: "The company that starts using VeroCV.",
    s2: "Company admin", s2d: "The CEO or contact person who manages the company in VeroCV.",
    s3: "Login", s3d: "What the admin logs in with.",
    s4: "Send login details", s4d: "We email the login details to the admin.",
    companyName: "Company name", orgNumber: "Organization number", industry: "Industry", industryPh: "e.g. IT consulting",
    size: "Company size", sizePh: "Choose…", website: "Website", companyPhone: "Company phone", address: "Address",
    firstName: "First name", lastName: "Last name", jobTitle: "Title", jobTitlePh: "e.g. CEO", phone: "Phone",
    workEmail: "Login email", workEmailHint: "The admin logs in to VeroCV with this email.",
    password: "Password", confirm: "Confirm password", generate: "Generate", copy: "Copy", copied: "Copied",
    show: "Show password", hide: "Hide password",
    rule8: "At least 8 characters", ruleMix: "Letters and numbers", ruleStrong: "A symbol or 12+ characters (recommended)",
    sendToggle: "Email the login details to the admin",
    sendOff: "No email will be sent. Share the login details with the admin yourself.",
    sendTo: "Send to", sendToHint: "Leave empty to send to the login email.",
    emailLang: "Email language", note: "Personal message (optional)", notePh: "e.g. Great talking to you today! Here's your account.",
    create: "Create company admin", creating: "Creating…", clear: "Clear form",
    required: "Required", invalidEmail: "Enter a valid email address", taken: "There's already an account with this email",
    pwShort: "At least 8 characters with letters and numbers", invalidPhone: "Enter a valid phone number (6–15 digits, may start with +)",
    pwMismatch: "The passwords don't match", checkFields: "Please check the highlighted fields.",
    failed: "Couldn't create the account. Please try again.",
    preview: "Email preview", to: "To",
    pvSubject: (c: string) => `Welcome to VeroCV – your login details${c ? ` (${c})` : ""}`,
    pvHi: (n: string) => `Hi ${n || "…"}!`,
    pvIntro: (c: string) => `${c || "Your company"} is now set up in VeroCV, and you have a company admin account. Here are your login details:`,
    pvEmail: "Email", pvPassword: "Password", pvButton: "Log in to VeroCV",
    pvNext: "Once you're logged in, add your company logo and details under Settings and create accounts for your managers.",
    doneTitle: "Company admin created", doneDesc: (n: string, c: string) => `${n} can now log in and set up ${c} in VeroCV.`,
    loginDetails: "Login details", copyAll: "Copy login details",
    sentTo: (e: string) => `Login details sent to ${e}`, notSent: "The login email couldn't be sent",
    notSentHint: "The account is created. Copy the login details and send them another way.",
    noEmail: "No email was sent — share the login details with the admin yourself.",
    another: "Create another", toCustomers: "Go to customers",
    copyText: (e: string, p: string, url: string) => `VeroCV login\nEmail: ${e}\nPassword: ${p}\nLog in: ${url}`,
  },
  sv: {
    title: "Skapa företagsadmin",
    subtitle: "Lägg upp en ny kund: företaget och dess adminkonto.",
    fromBooking: "Ifyllt från en demobokning — den markeras som Kund (vunnen) när kontot skapas.",
    s1: "Företag", s1d: "Företaget som börjar använda VeroCV.",
    s2: "Företagsadmin", s2d: "VD eller kontaktperson som sköter företaget i VeroCV.",
    s3: "Inloggning", s3d: "Vad admin loggar in med.",
    s4: "Skicka inloggningsuppgifter", s4d: "Vi mejlar inloggningsuppgifterna till admin.",
    companyName: "Företagsnamn", orgNumber: "Organisationsnummer", industry: "Bransch", industryPh: "t.ex. IT-konsult",
    size: "Företagsstorlek", sizePh: "Välj…", website: "Webbplats", companyPhone: "Företagets telefon", address: "Adress",
    firstName: "Förnamn", lastName: "Efternamn", jobTitle: "Titel", jobTitlePh: "t.ex. VD", phone: "Telefon",
    workEmail: "Inloggningsmejl", workEmailHint: "Admin loggar in i VeroCV med den här e-postadressen.",
    password: "Lösenord", confirm: "Bekräfta lösenord", generate: "Generera", copy: "Kopiera", copied: "Kopierat",
    show: "Visa lösenord", hide: "Dölj lösenord",
    rule8: "Minst 8 tecken", ruleMix: "Bokstäver och siffror", ruleStrong: "Ett specialtecken eller 12+ tecken (rekommenderas)",
    sendToggle: "Mejla inloggningsuppgifterna till admin",
    sendOff: "Inget mejl skickas. Ge admin inloggningsuppgifterna själv.",
    sendTo: "Skicka till", sendToHint: "Lämna tomt för att skicka till inloggningsmejlen.",
    emailLang: "Mejlets språk", note: "Personligt meddelande (valfritt)", notePh: "t.ex. Kul att prata med dig idag! Här är ert konto.",
    create: "Skapa företagsadmin", creating: "Skapar…", clear: "Rensa formuläret",
    required: "Obligatoriskt", invalidEmail: "Ange en giltig e-postadress", taken: "Det finns redan ett konto med den här e-postadressen",
    pwShort: "Minst 8 tecken med bokstäver och siffror", invalidPhone: "Ange ett giltigt telefonnummer (6–15 siffror, får börja med +)",
    pwMismatch: "Lösenorden matchar inte", checkFields: "Kontrollera de markerade fälten.",
    failed: "Kunde inte skapa kontot. Försök igen.",
    preview: "Förhandsvisning av mejlet", to: "Till",
    pvSubject: (c: string) => `Välkommen till VeroCV – dina inloggningsuppgifter${c ? ` (${c})` : ""}`,
    pvHi: (n: string) => `Hej ${n || "…"}!`,
    pvIntro: (c: string) => `Nu är ${c || "ert företag"} på plats i VeroCV och du har fått ett konto som företagsadmin. Här är dina inloggningsuppgifter:`,
    pvEmail: "E-post", pvPassword: "Lösenord", pvButton: "Logga in på VeroCV",
    pvNext: "När du har loggat in kan du lägga till företagets logga och uppgifter under Inställningar och skapa konton åt era chefer.",
    doneTitle: "Företagsadmin skapad", doneDesc: (n: string, c: string) => `${n} kan nu logga in och lägga upp ${c} i VeroCV.`,
    loginDetails: "Inloggningsuppgifter", copyAll: "Kopiera inloggningsuppgifter",
    sentTo: (e: string) => `Inloggningsuppgifterna skickades till ${e}`, notSent: "Mejlet med inloggningsuppgifterna kunde inte skickas",
    notSentHint: "Kontot är skapat. Kopiera inloggningsuppgifterna och skicka dem på annat sätt.",
    noEmail: "Inget mejl skickades — ge admin inloggningsuppgifterna själv.",
    another: "Skapa en till", toCustomers: "Till kunder",
    copyText: (e: string, p: string, url: string) => `VeroCV-inloggning\nE-post: ${e}\nLösenord: ${p}\nLogga in: ${url}`,
  },
}
type Tx = (typeof TX)["en"]

const isEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim())

function generatePassword(len = 14) {
  const sets = ["ABCDEFGHJKMNPQRSTUVWXYZ", "abcdefghjkmnpqrstuvwxyz", "23456789", "!#%&*?@$"]
  const all = sets.join("")
  const rnd = (n: number) => {
    const a = new Uint32Array(1)
    crypto.getRandomValues(a)
    return a[0]! % n
  }
  const chars = sets.map((s) => s[rnd(s.length)]!)
  while (chars.length < len) chars.push(all[rnd(all.length)]!)
  for (let i = chars.length - 1; i > 0; i--) {
    const j = rnd(i + 1)
    const tmp = chars[i]!
    chars[i] = chars[j]!
    chars[j] = tmp
  }
  return chars.join("")
}

async function copyToClipboard(text: string) {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    return false
  }
}

interface Form {
  companyName: string; orgNumber: string; industry: string; companySize: string
  companyWebsite: string; companyPhone: string; companyAddress: string
  firstName: string; lastName: string; jobTitle: string; phone: string
  workEmail: string; password: string; confirmPassword: string
  sendInvite: boolean; sendTo: string; emailLanguage: Lang; note: string
}
type Errors = Partial<Record<keyof Form, string | undefined>>

const inputCls = (err?: string) =>
  `w-full px-3.5 py-2.5 rounded-xl border text-base sm:text-sm text-gray-800 placeholder-gray-300 bg-white outline-none transition-all focus:ring-2 ${err ? "border-red-300 focus:ring-red-100" : "border-gray-200 focus:ring-blue-100 focus:border-blue-300"}`

function Field({ label, required, hint, error, children, className = "" }: {
  label: string; required?: boolean; hint?: string; error?: string | undefined; children: React.ReactNode; className?: string
}) {
  return (
    <div className={className}>
      <label className="block text-sm font-medium text-gray-700 mb-1.5">
        {label}{required && <span className="text-red-500 ml-0.5">*</span>}
      </label>
      {children}
      {error ? <p className="text-xs text-red-600 mt-1">{error}</p> : hint ? <p className="text-xs text-gray-400 mt-1">{hint}</p> : null}
    </div>
  )
}

function Section({ n, title, desc, children }: { n: number; title: string; desc: string; children: React.ReactNode }) {
  return (
    <section className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 sm:p-6">
      <div className="flex items-start gap-3 mb-5">
        <span className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold text-white flex-shrink-0" style={{ backgroundColor: NAVY }}>{n}</span>
        <div>
          <h2 className="text-base font-semibold text-gray-900">{title}</h2>
          <p className="text-xs text-gray-500 mt-0.5">{desc}</p>
        </div>
      </div>
      {children}
    </section>
  )
}

export default function CreateCompanyAdmin() {
  const { language } = useSalesTeamTranslations()
  const { setView, prefill, clearPrefill } = useSalesTeam()
  const lang: Lang = language === "en" ? "en" : "sv"
  const tx: Tx = TX[lang]

  const empty = (): Form => ({
    companyName: "", orgNumber: "", industry: "", companySize: "", companyWebsite: "", companyPhone: "", companyAddress: "",
    firstName: "", lastName: "", jobTitle: "", phone: "",
    workEmail: "", password: "", confirmPassword: "",
    sendInvite: true, sendTo: "", emailLanguage: lang, note: "",
  })

  const [form, setForm] = useState<Form>(empty)
  const [demoBookingId, setDemoBookingId] = useState<string | null>(null)
  const [errors, setErrors] = useState<Errors>({})
  const [showPw, setShowPw] = useState(false)
  const [copiedPw, setCopiedPw] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState("")
  const [done, setDone] = useState<null | { name: string; company: string; workEmail: string; password: string; emailStatus: { sent: boolean; to?: string; error?: string } }>(null)
  const [copiedAll, setCopiedAll] = useState(false)

  // Opened from a demo booking → fill in what we know.
  useEffect(() => {
    if (!prefill) return
    setForm((f) => ({
      ...f,
      firstName: prefill.firstName ?? f.firstName,
      lastName: prefill.lastName ?? f.lastName,
      workEmail: prefill.email ?? f.workEmail,
      phone: (prefill.phone ?? f.phone).replace(/[^\d+]/g, ""),
      jobTitle: prefill.jobTitle ?? f.jobTitle,
      emailLanguage: prefill.language ?? f.emailLanguage,
    }))
    setDemoBookingId(prefill.demoBookingId ?? null)
    clearPrefill()
  }, [prefill, clearPrefill])

  const set = <K extends keyof Form>(k: K, v: Form[K]) => {
    setForm((f) => ({ ...f, [k]: v }))
    setErrors((e) => ({ ...e, [k]: undefined }))
    setSubmitError("")
  }

  const rules = useMemo(() => [
    { ok: form.password.length >= 8, label: tx.rule8, required: true },
    { ok: /[A-Za-z]/.test(form.password) && /\d/.test(form.password), label: tx.ruleMix, required: true },
    { ok: /[^A-Za-z0-9]/.test(form.password) || form.password.length >= 12, label: tx.ruleStrong, required: false },
  ], [form.password, tx])

  const generate = () => {
    const pw = generatePassword()
    setForm((f) => ({ ...f, password: pw, confirmPassword: pw }))
    setErrors((e) => ({ ...e, password: undefined, confirmPassword: undefined }))
    setShowPw(true)
  }

  const validate = (): Errors => {
    const e: Errors = {}
    if (!form.companyName.trim()) e.companyName = tx.required
    if (!form.firstName.trim()) e.firstName = tx.required
    if (!form.lastName.trim()) e.lastName = tx.required
    if (!form.workEmail.trim()) e.workEmail = tx.required
    else if (!isEmail(form.workEmail)) e.workEmail = tx.invalidEmail
    if (!isValidPhone(form.phone)) e.phone = tx.invalidPhone
    if (!isValidPhone(form.companyPhone)) e.companyPhone = tx.invalidPhone
    if (!rules[0]!.ok || !rules[1]!.ok) e.password = tx.pwShort
    if (!form.confirmPassword) e.confirmPassword = tx.required
    else if (form.confirmPassword !== form.password) e.confirmPassword = tx.pwMismatch
    if (form.sendInvite && form.sendTo.trim() && !isEmail(form.sendTo)) e.sendTo = tx.invalidEmail
    return e
  }

  const submit = async (ev: React.FormEvent) => {
    ev.preventDefault()
    const e = validate()
    setErrors(e)
    if (Object.keys(e).length) {
      setSubmitError(tx.checkFields)
      requestAnimationFrame(() => document.querySelector("[aria-invalid='true']")?.scrollIntoView({ behavior: "smooth", block: "center" }))
      return
    }
    setSubmitting(true)
    setSubmitError("")
    try {
      const res = await fetch("/api/sales-team/create-company-admin", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          companyName: form.companyName, orgNumber: form.orgNumber, industry: form.industry, companySize: form.companySize,
          companyWebsite: form.companyWebsite, companyPhone: form.companyPhone, companyAddress: form.companyAddress,
          firstName: form.firstName, lastName: form.lastName, jobTitle: form.jobTitle, phone: form.phone,
          workEmail: form.workEmail, password: form.password,
          sendInvite: form.sendInvite, sendTo: form.sendTo, note: form.note, language: form.emailLanguage,
          ...(demoBookingId ? { demoBookingId } : {}),
        }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        const fe = (data?.fieldErrors ?? {}) as Record<string, string>
        const mapped: Errors = {}
        for (const [k, v] of Object.entries(fe)) {
          mapped[k as keyof Form] =
            v === "taken" ? tx.taken
              : v === "invalid" ? (k.toLowerCase().includes("phone") ? tx.invalidPhone : tx.invalidEmail)
                : v === "weak" ? tx.pwShort : tx.required
        }
        setErrors(mapped)
        setSubmitError(Object.keys(mapped).length ? tx.checkFields : data?.message || tx.failed)
        return
      }
      setDone({
        name: `${form.firstName.trim()} ${form.lastName.trim()}`,
        company: form.companyName.trim(),
        workEmail: form.workEmail.trim().toLowerCase(),
        password: form.password,
        emailStatus: data?.emailStatus ?? { sent: false },
      })
      setShowPw(false)
      notifySalesChanged()
    } catch {
      setSubmitError(tx.failed)
    } finally {
      setSubmitting(false)
    }
  }

  const reset = () => {
    setForm(empty())
    setErrors({})
    setSubmitError("")
    setShowPw(false)
    setDone(null)
    setCopiedAll(false)
    setDemoBookingId(null)
  }

  const loginUrl = typeof window !== "undefined" ? `${window.location.origin}/companies/auth/login` : "/companies/auth/login"

  /* ═══ Success ═══ */
  if (done) {
    const copyAll = async () => {
      if (await copyToClipboard(tx.copyText(done.workEmail, done.password, loginUrl))) {
        setCopiedAll(true)
        setTimeout(() => setCopiedAll(false), 2000)
      }
    }
    const s = done.emailStatus
    return (
      <div className="max-w-xl mx-auto py-6">
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 sm:p-8">
          <div className="text-center">
            <div className="w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4 bg-green-50">
              <Icon icon="tabler:check" className="w-8 h-8 text-green-600" />
            </div>
            <h1 className="text-xl font-bold text-gray-900">{tx.doneTitle}</h1>
            <p className="text-sm text-gray-500 mt-1">{tx.doneDesc(done.name, done.company)}</p>
          </div>
          <div className="mt-6">
            {s.sent ? (
              <div className="flex items-start gap-3 p-3.5 rounded-xl bg-green-50 border border-green-100 text-sm text-green-800">
                <Icon icon="tabler:mail-check" className="w-5 h-5 flex-shrink-0 mt-0.5" />
                <span>{tx.sentTo(s.to ?? "")}</span>
              </div>
            ) : s.to ? (
              <div className="flex items-start gap-3 p-3.5 rounded-xl bg-amber-50 border border-amber-100 text-sm text-amber-800">
                <Icon icon="tabler:mail-exclamation" className="w-5 h-5 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold">{tx.notSent}</p>
                  <p className="mt-0.5">{tx.notSentHint}</p>
                  {s.error && <p className="mt-1 text-xs opacity-80">{s.error}</p>}
                </div>
              </div>
            ) : (
              <div className="flex items-start gap-3 p-3.5 rounded-xl bg-gray-50 border border-gray-100 text-sm text-gray-700">
                <Icon icon="tabler:info-circle" className="w-5 h-5 flex-shrink-0 mt-0.5" />
                <span>{tx.noEmail}</span>
              </div>
            )}
          </div>
          <div className="mt-5 rounded-xl border border-gray-100 bg-gray-50/60 divide-y divide-gray-100">
            <p className="px-4 py-2.5 text-[11px] font-semibold uppercase tracking-widest text-gray-400">{tx.loginDetails}</p>
            <div className="px-4 py-3 flex items-center justify-between gap-3">
              <span className="text-sm text-gray-500">{tx.workEmail}</span>
              <span className="text-sm font-semibold text-gray-900 truncate">{done.workEmail}</span>
            </div>
            <div className="px-4 py-3 flex items-center justify-between gap-3">
              <span className="text-sm text-gray-500">{tx.password}</span>
              <span className="flex items-center gap-2">
                <span className="text-sm font-semibold text-gray-900 font-mono">{showPw ? done.password : "•".repeat(Math.min(done.password.length, 14))}</span>
                <button type="button" onClick={() => setShowPw((v) => !v)} className="p-1 text-gray-400 hover:text-gray-600" aria-label={showPw ? tx.hide : tx.show}>
                  <Icon icon={showPw ? "tabler:eye-off" : "tabler:eye"} className="w-4 h-4" />
                </button>
              </span>
            </div>
          </div>
          <button type="button" onClick={copyAll} className="mt-3 w-full flex items-center justify-center gap-2 py-2.5 rounded-xl border border-gray-200 text-sm font-medium text-gray-700 hover:bg-gray-50">
            <Icon icon={copiedAll ? "tabler:check" : "tabler:copy"} className="w-4 h-4" />
            {copiedAll ? tx.copied : tx.copyAll}
          </button>
          <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button type="button" onClick={() => setView("customers")} className="py-3 rounded-xl border border-gray-200 text-sm font-semibold text-gray-700 hover:bg-gray-50">
              {tx.toCustomers}
            </button>
            <button type="button" onClick={reset} className="py-3 rounded-xl text-white text-sm font-semibold hover:shadow-md" style={{ backgroundColor: NAVY }}>
              {tx.another}
            </button>
          </div>
        </div>
      </div>
    )
  }

  /* ═══ Form ═══ */
  const pv = TX[form.emailLanguage]
  const pvTo = form.sendTo.trim() || form.workEmail.trim()
  return (
    <form onSubmit={submit} noValidate className="max-w-6xl mx-auto">
      <div className="mb-6 flex items-center gap-3">
        <div className="p-2.5 rounded-xl" style={{ backgroundColor: NAVY }}>
          <Icon icon="tabler:building-plus" className="w-5 h-5 text-white" />
        </div>
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-gray-900">{tx.title}</h1>
          <p className="text-sm text-gray-500">{tx.subtitle}</p>
        </div>
      </div>

      {demoBookingId && (
        <div className="mb-5 flex items-start gap-2 px-4 py-3 rounded-xl border border-blue-100 bg-blue-50/70 text-sm text-blue-950">
          <Icon icon="tabler:calendar-event" className="w-4 h-4 mt-0.5 flex-shrink-0" />
          {tx.fromBooking}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        <div className="lg:col-span-2 space-y-5">
          <Section n={1} title={tx.s1} desc={tx.s1d}>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field label={tx.companyName} required error={errors.companyName} className="sm:col-span-2">
                <input value={form.companyName} onChange={(e) => set("companyName", e.target.value)} placeholder="Acme AB" autoComplete="off" aria-invalid={!!errors.companyName} className={inputCls(errors.companyName)} />
              </Field>
              <Field label={tx.orgNumber}>
                <input value={form.orgNumber} onChange={(e) => set("orgNumber", e.target.value.replace(/[^\d-]/g, "").slice(0, 11))} placeholder="556677-8899" inputMode="numeric" className={inputCls()} />
              </Field>
              <Field label={tx.industry}>
                <input value={form.industry} onChange={(e) => set("industry", e.target.value)} placeholder={tx.industryPh} className={inputCls()} />
              </Field>
              <Field label={tx.size}>
                <select value={form.companySize} onChange={(e) => set("companySize", e.target.value)} className={`${inputCls()} cursor-pointer`}>
                  <option value="">{tx.sizePh}</option>
                  {SIZES.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </Field>
              <Field label={tx.website}>
                <input value={form.companyWebsite} onChange={(e) => set("companyWebsite", e.target.value)} placeholder="https://acme.se" className={inputCls()} />
              </Field>
              <Field label={tx.companyPhone} error={errors.companyPhone}>
                <PhoneInput value={form.companyPhone} onChange={(v) => set("companyPhone", v)} placeholder="+4681234567" aria-invalid={!!errors.companyPhone} className={inputCls(errors.companyPhone)} />
              </Field>
              <Field label={tx.address}>
                <input value={form.companyAddress} onChange={(e) => set("companyAddress", e.target.value)} placeholder="Storgatan 1, 111 22 Stockholm" className={inputCls()} />
              </Field>
            </div>
          </Section>

          <Section n={2} title={tx.s2} desc={tx.s2d}>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field label={tx.firstName} required error={errors.firstName}>
                <input value={form.firstName} onChange={(e) => set("firstName", e.target.value)} placeholder="Anna" autoComplete="off" aria-invalid={!!errors.firstName} className={inputCls(errors.firstName)} />
              </Field>
              <Field label={tx.lastName} required error={errors.lastName}>
                <input value={form.lastName} onChange={(e) => set("lastName", e.target.value)} placeholder="Karlsson" autoComplete="off" aria-invalid={!!errors.lastName} className={inputCls(errors.lastName)} />
              </Field>
              <Field label={tx.jobTitle}>
                <input value={form.jobTitle} onChange={(e) => set("jobTitle", e.target.value)} placeholder={tx.jobTitlePh} className={inputCls()} />
              </Field>
              <Field label={tx.phone} error={errors.phone}>
                <PhoneInput value={form.phone} onChange={(v) => set("phone", v)} placeholder="+46701234567" autoComplete="off" aria-invalid={!!errors.phone} className={inputCls(errors.phone)} />
              </Field>
            </div>
          </Section>

          <Section n={3} title={tx.s3} desc={tx.s3d}>
            <div className="grid grid-cols-1 gap-4">
              <Field label={tx.workEmail} required hint={tx.workEmailHint} error={errors.workEmail}>
                <div className="relative">
                  <Icon icon="tabler:mail" className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <input type="email" value={form.workEmail} onChange={(e) => set("workEmail", e.target.value)} placeholder="anna@acme.se" autoComplete="off" aria-invalid={!!errors.workEmail} className={`${inputCls(errors.workEmail)} pl-9`} />
                </div>
              </Field>
              <Field label={tx.password} required error={errors.password}>
                <div className="flex gap-2">
                  <div className="relative flex-1 min-w-0">
                    <Icon icon="tabler:lock" className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <input type={showPw ? "text" : "password"} value={form.password} onChange={(e) => set("password", e.target.value)}
                      autoComplete="new-password" aria-invalid={!!errors.password} className={`${inputCls(errors.password)} pl-9 pr-20 font-mono`} />
                    <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center">
                      {form.password && (
                        <button type="button" tabIndex={-1} title={copiedPw ? tx.copied : tx.copy} aria-label={tx.copy}
                          onClick={async () => { if (await copyToClipboard(form.password)) { setCopiedPw(true); setTimeout(() => setCopiedPw(false), 1500) } }}
                          className="p-1.5 text-gray-400 hover:text-gray-600">
                          <Icon icon={copiedPw ? "tabler:check" : "tabler:copy"} className="w-4 h-4" />
                        </button>
                      )}
                      <button type="button" tabIndex={-1} onClick={() => setShowPw((v) => !v)} aria-label={showPw ? tx.hide : tx.show} className="p-1.5 text-gray-400 hover:text-gray-600">
                        <Icon icon={showPw ? "tabler:eye-off" : "tabler:eye"} className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                  <button type="button" onClick={generate} className="flex items-center gap-1.5 px-3.5 rounded-xl border border-gray-200 text-sm font-medium text-gray-700 hover:bg-gray-50 flex-shrink-0">
                    <Icon icon="tabler:wand" className="w-4 h-4" />
                    <span className="hidden sm:inline">{tx.generate}</span>
                  </button>
                </div>
                <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
                  {rules.map((r) => (
                    <li key={r.label} className={`flex items-center gap-1.5 text-xs ${r.ok ? "text-green-700" : r.required ? "text-gray-500" : "text-gray-400"}`}>
                      <Icon icon={r.ok ? "tabler:circle-check-filled" : "tabler:circle"} className="w-3.5 h-3.5" />
                      {r.label}
                    </li>
                  ))}
                </ul>
              </Field>
              <Field label={tx.confirm} required error={errors.confirmPassword}>
                <div className="relative">
                  <Icon icon={form.confirmPassword && form.confirmPassword === form.password ? "tabler:lock-check" : "tabler:lock"} className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <input type={showPw ? "text" : "password"} value={form.confirmPassword} onChange={(e) => set("confirmPassword", e.target.value)}
                    autoComplete="new-password" aria-invalid={!!errors.confirmPassword} className={`${inputCls(errors.confirmPassword)} pl-9 font-mono`} />
                </div>
              </Field>
            </div>
          </Section>

          <Section n={4} title={tx.s4} desc={tx.s4d}>
            <label className="flex items-center gap-3 p-3.5 rounded-xl border border-gray-100 bg-gray-50/60 cursor-pointer">
              <button type="button" role="switch" aria-checked={form.sendInvite} onClick={() => set("sendInvite", !form.sendInvite)}
                className="relative w-10 h-6 rounded-full transition-colors flex-shrink-0"
                style={{ backgroundColor: form.sendInvite ? NAVY : "rgb(209,213,219)" }}>
                <span className={`absolute top-1 left-1 w-4 h-4 bg-white rounded-full shadow transition-transform ${form.sendInvite ? "translate-x-4" : ""}`} />
              </button>
              <span className="text-sm font-medium text-gray-700">{tx.sendToggle}</span>
            </label>
            {form.sendInvite ? (
              <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Field label={tx.sendTo} hint={tx.sendToHint} error={errors.sendTo} className="sm:col-span-2">
                  <input type="email" value={form.sendTo} onChange={(e) => set("sendTo", e.target.value)} placeholder={form.workEmail || "anna@acme.se"} autoComplete="off" aria-invalid={!!errors.sendTo} className={inputCls(errors.sendTo)} />
                </Field>
                <Field label={tx.emailLang}>
                  <div className="flex gap-2">
                    {(["sv", "en"] as const).map((l) => (
                      <button key={l} type="button" onClick={() => set("emailLanguage", l)}
                        className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl border text-sm font-medium transition-all ${form.emailLanguage === l ? "text-white" : "border-gray-200 text-gray-600 hover:bg-gray-50"}`}
                        style={form.emailLanguage === l ? { backgroundColor: NAVY, borderColor: NAVY } : undefined}>
                        <Icon icon={l === "sv" ? "circle-flags:se" : "circle-flags:gb"} className="w-4 h-4" />
                        {l === "sv" ? "Svenska" : "English"}
                      </button>
                    ))}
                  </div>
                </Field>
                <Field label={tx.note} className="sm:col-span-2">
                  <textarea rows={3} value={form.note} maxLength={2000} onChange={(e) => set("note", e.target.value)} placeholder={tx.notePh} className={`${inputCls()} resize-none`} />
                </Field>
              </div>
            ) : (
              <p className="mt-3 flex items-start gap-2 text-sm text-gray-500">
                <Icon icon="tabler:info-circle" className="w-4 h-4 mt-0.5 flex-shrink-0" />
                {tx.sendOff}
              </p>
            )}
          </Section>

          {submitError && (
            <div role="alert" className="flex items-center gap-2 px-4 py-3 rounded-xl border border-red-200 bg-red-50 text-sm text-red-700">
              <Icon icon="tabler:alert-circle" className="w-4 h-4 flex-shrink-0" />
              {submitError}
            </div>
          )}
          <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-3">
            <button type="button" onClick={reset} className="px-5 py-3 rounded-xl text-sm font-medium text-gray-600 hover:bg-white">{tx.clear}</button>
            <button type="submit" disabled={submitting}
              className="flex items-center justify-center gap-2 px-6 py-3 rounded-xl text-white text-sm font-semibold hover:shadow-lg transition-all disabled:opacity-60 disabled:cursor-not-allowed"
              style={{ backgroundColor: NAVY }}>
              <Icon icon={submitting ? "tabler:loader-2" : "tabler:building-plus"} className={`w-4 h-4 ${submitting ? "animate-spin" : ""}`} />
              {submitting ? tx.creating : tx.create}
            </button>
          </div>
        </div>

        {/* ── Email preview ── */}
        <aside className="lg:sticky lg:top-4">
          <p className="text-[11px] font-semibold uppercase tracking-widest text-gray-400 mb-2 px-1">{tx.preview}</p>
          {form.sendInvite ? (
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
              <div className="px-4 py-3 border-b border-gray-100 text-xs space-y-1">
                <p className="text-gray-500 truncate"><span className="font-semibold text-gray-700">{tx.to}:</span> {pvTo || "—"}</p>
                <p className="text-gray-700 font-semibold">{pv.pvSubject(form.companyName.trim())}</p>
              </div>
              <div className="px-4 py-2.5 text-white text-sm font-bold" style={{ backgroundColor: NAVY }}>VeroCV</div>
              <div className="p-4 text-[13px] text-gray-700 space-y-3">
                <p className="font-semibold text-gray-900">{pv.pvHi(form.firstName.trim())}</p>
                <p>{pv.pvIntro(form.companyName.trim())}</p>
                <div className="rounded-lg border border-gray-100 bg-gray-50 divide-y divide-gray-100 text-xs">
                  <div className="flex justify-between gap-2 px-3 py-2"><span className="text-gray-500">{pv.pvEmail}</span><span className="font-semibold text-gray-900 truncate">{form.workEmail.trim().toLowerCase() || "—"}</span></div>
                  <div className="flex justify-between gap-2 px-3 py-2"><span className="text-gray-500">{pv.pvPassword}</span><span className="font-semibold text-gray-900 font-mono">{form.password ? (showPw ? form.password : "•".repeat(Math.min(form.password.length, 14))) : "—"}</span></div>
                </div>
                <div className="text-center">
                  <span className="inline-block px-4 py-2 rounded-lg text-white text-xs font-bold" style={{ backgroundColor: NAVY }}>{pv.pvButton}</span>
                </div>
                <p className="text-xs">{pv.pvNext}</p>
                {form.note.trim() && (
                  <div className="p-2.5 rounded-lg bg-blue-50 border-l-2 text-xs whitespace-pre-wrap break-words" style={{ borderColor: NAVY }}>{form.note.trim()}</div>
                )}
              </div>
            </div>
          ) : (
            <div className="bg-white rounded-2xl border border-dashed border-gray-200 p-6 text-center">
              <Icon icon="tabler:mail-off" className="w-8 h-8 text-gray-300 mx-auto mb-2" />
              <p className="text-sm text-gray-500">{tx.sendOff}</p>
            </div>
          )}
        </aside>
      </div>
    </form>
  )
}
