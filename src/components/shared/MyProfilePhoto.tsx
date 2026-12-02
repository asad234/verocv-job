"use client"
// ══════════════════════════════════════════════════════════════════════
// FILE LOCATION:  src/components/shared/MyProfilePhoto.tsx   (NEW)
// "Profile image" for the logged-in user (employees: My account → Profile image).
// Same as the manager / business-admin photo: pick a file → it's uploaded and saved
// straight away (POST /api/user/profile-photo). "Remove" deletes it.
// onChange(url) lets the page update anything else that shows the photo (e.g. the header).
// ══════════════════════════════════════════════════════════════════════

import type React from "react"
import { useEffect, useRef, useState } from "react"
import { Icon } from "@iconify/react"
import { toast } from "sonner"
import ProfilePhoto from "@/components/shared/ProfilePhoto"
import { IMAGE_ACCEPT, imageProblem } from "@/utils/imageRules"

const NAVY = "rgb(5,22,80)"

export default function MyProfilePhoto({
  name, language = "sv", onChange,
}: { name: string; language?: "sv" | "en"; onChange?: (url: string | null) => void }) {
  const isEn = language === "en"
  const [url, setUrl] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    fetch("/api/user/profile-photo", { credentials: "include", cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((b) => setUrl(b?.data?.url ?? null))
      .catch(() => { /* show initials */ })
      .finally(() => setLoading(false))
  }, [])

  const call = async (init: RequestInit) => {
    setBusy(true)
    const id = toast.loading(isEn ? "Saving photo…" : "Sparar bild…")
    try {
      const res = await fetch("/api/user/profile-photo", { credentials: "include", ...init })
      const body = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(body?.message || (isEn ? "Couldn't save the photo." : "Kunde inte spara bilden."))
      const next: string | null = body?.data?.url ?? null
      setUrl(next)
      onChange?.(next)
      toast.success(init.method === "DELETE" ? (isEn ? "Photo removed" : "Bilden är borttagen") : (isEn ? "Photo saved!" : "Bilden är sparad!"), { id })
    } catch (e) {
      toast.error((e as Error).message, { id })
    } finally {
      setBusy(false)
    }
  }

  const onFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = "" // so the same file can be picked again
    if (!file) return
    const problem = imageProblem(file, isEn)
    if (problem) { toast.error(problem); return }
    const form = new FormData()
    form.append("file", file)
    call({ method: "POST", body: form })
  }

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-lg sm:text-xl font-semibold text-gray-800">{isEn ? "Profile photo" : "Profilbild"}</h2>
      </div>
      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5">
        <button type="button" onClick={() => !busy && fileRef.current?.click()} disabled={busy || loading}
          aria-label={isEn ? "Upload profile photo" : "Ladda upp profilbild"}
          className="relative w-28 h-28 rounded-full flex-shrink-0 group focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-300">
          {loading
            ? <span className="block w-28 h-28 rounded-full bg-gray-100 animate-pulse" />
            : <ProfilePhoto src={url} name={name || "?"} size={112} />}
          <span className="absolute inset-0 rounded-full bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
            <Icon icon="tabler:camera" className="w-8 h-8 text-white" />
          </span>
          {busy && (
            <span className="absolute inset-0 rounded-full bg-white/60 flex items-center justify-center">
              <Icon icon="tabler:loader-2" className="w-8 h-8 text-gray-500 animate-spin" />
            </span>
          )}
        </button>
        <div>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => fileRef.current?.click()} disabled={busy || loading}
              className="flex items-center gap-1.5 px-4 py-2 text-sm font-medium rounded-xl text-white disabled:opacity-50"
              style={{ backgroundColor: NAVY }}>
              <Icon icon="tabler:upload" className="w-4 h-4" />
              {url ? (isEn ? "Change photo" : "Byt bild") : (isEn ? "Upload photo" : "Ladda upp bild")}
            </button>
            {url && (
              <button type="button" onClick={() => call({ method: "DELETE" })} disabled={busy}
                className="px-4 py-2 text-sm font-medium rounded-xl border border-red-200 text-red-500 hover:bg-red-50 disabled:opacity-50">
                {isEn ? "Remove" : "Ta bort"}
              </button>
            )}
          </div>
          <p className="text-xs text-gray-400 mt-2">
            {isEn ? "JPG, PNG, GIF or WebP · max 2 MB · saved straight away" : "JPG, PNG, GIF eller WebP · max 2 MB · sparas direkt"}
          </p>
          <input ref={fileRef} type="file" accept={IMAGE_ACCEPT} className="hidden" onChange={onFile} />
        </div>
      </div>
    </div>
  )
}
