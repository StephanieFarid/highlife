"use client"

import {
  INSPECTION_FORM_STORAGE_KEY,
  type InspectionFormPayload,
} from "@/lib/inspectionFormStorage"
import React, { useEffect, useRef, useState } from "react"

function formatDisplayDate(iso: string): string {
  if (!iso.trim()) return ""
  const d = new Date(`${iso}T12:00:00`)
  if (Number.isNaN(d.getTime())) return iso
  return d.toLocaleDateString(undefined, {
    year: "numeric",
    month: "long",
    day: "numeric",
  })
}

function RuleField({
  label,
  narrow,
  value,
  uppercase = true,
  className = "",
}: {
  label: string
  narrow?: boolean
  value?: string
  uppercase?: boolean
  className?: string
}) {
  return (
    <div className={`flex items-end gap-2 ${className}`}>
      <span
        className={`shrink-0 font-bold ${uppercase ? "uppercase tracking-wide" : ""}`}
      >
        {label}
      </span>
      <span
        className={`block min-h-[1.15em] min-w-0 flex-1 border-b border-black pb-0.5 ${narrow ? "max-w-[12rem]" : ""}`}
      >
        {value ?? ""}
      </span>
    </div>
  )
}

function SignatureLine({
  label,
  dataUrl,
}: {
  label: string
  dataUrl: string | null | undefined
}) {
  return (
    <div className="flex items-end gap-2">
      <span className="shrink-0 font-bold">{label}</span>
      <div className="relative flex min-h-[3.25rem] min-w-0 flex-1 items-end border-b border-black pb-0.5">
        {dataUrl ? (
          // eslint-disable-next-line @next/next/no-img-element -- data URL from canvas
          <img
            src={dataUrl}
            alt=""
            className="max-h-14 max-w-full object-contain object-left-bottom"
          />
        ) : (
          <span className="min-h-[1.15em] w-full" />
        )}
      </div>
    </div>
  )
}

const PDF_FILENAME = "redington-towers-ac-inspection-form.pdf"

export default function FinalFormPage() {
  const [payload, setPayload] = useState<InspectionFormPayload | null>(null)
  const [emailTo, setEmailTo] = useState("")
  const [sendBusy, setSendBusy] = useState(false)
  const formArticleRef = useRef<HTMLElement>(null)

  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(INSPECTION_FORM_STORAGE_KEY)
      if (raw) {
        const parsed = JSON.parse(raw) as InspectionFormPayload
        setPayload(parsed)
      }
    } catch {
      setPayload(null)
    }
  }, [])

  const displayDate = formatDisplayDate(payload?.date ?? "")

  const handleSendEmail = async () => {
    const to = emailTo.trim()
    if (!to || !formArticleRef.current) return

    const subject = "Redington Towers #2 — AC drain line inspection form"
    const bodyNote = `Please attach the PDF "${PDF_FILENAME}" to this message (it was just saved from your browser).`

    setSendBusy(true)
    try {
      const { exportElementToPdfBlob } = await import("@/lib/exportFormPdf")
      const blob = await exportElementToPdfBlob(formArticleRef.current)
      const file = new File([blob], PDF_FILENAME, { type: "application/pdf" })

      if (
        typeof navigator !== "undefined" &&
        typeof navigator.share === "function" &&
        typeof navigator.canShare === "function" &&
        navigator.canShare({ files: [file] })
      ) {
        try {
          await navigator.share({
            files: [file],
            title: subject,
            text: `Send to: ${to}`,
          })
          return
        } catch (err) {
          if (err instanceof Error && err.name === "AbortError") return
          /* fall through: download + mailto */
        }
      }

      const url = URL.createObjectURL(blob)
      const a = document.createElement("a")
      a.href = url
      a.download = PDF_FILENAME
      a.rel = "noopener"
      document.body.appendChild(a)
      a.click()
      a.remove()
      URL.revokeObjectURL(url)

      window.location.href = `mailto:${to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(bodyNote)}`
    } finally {
      setSendBusy(false)
    }
  }

  return (
    <div className="min-h-full bg-neutral-100 py-8 print:bg-white print:py-0">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 lg:flex-row lg:items-start lg:gap-8 lg:px-6 print:block print:max-w-[48rem]">
        <article
          ref={formArticleRef}
          className="min-w-0 flex-1 bg-white px-8 py-10 text-black shadow-sm print:shadow-none print:px-6 font-serif text-[15px] leading-snug"
          style={{ fontFamily: "Times New Roman, Times, serif" }}
        >
        <header className="text-center">
          <h1 className="text-lg font-bold uppercase tracking-tight md:text-xl">
            Redington Towers #2
          </h1>
          <h2 className="mt-1 text-base font-bold uppercase tracking-tight md:text-lg">
            Air Conditioning Drain Line Inspection Form
          </h2>
        </header>

        <section className="mt-10 space-y-5">
          <RuleField label="Name:" value={payload?.name} />
          <RuleField label="Unit #:" narrow value={payload?.unit} />
          <RuleField label="Lines cleaned on:" value={displayDate} />
        </section>

        <section className="mt-8">
          <p className="text-justify leading-relaxed">
            I certify that I have, or a licensed contractor has, inspected and cleaned the Air
            Conditioning drain lines within my unit in accordance with the policy adopted by
            Redington Towers #2. This should include: checking coils, checking pressures, cleaning
            the drain lines (both the visible PVC and the internal) and possibly putting
            anti-bacteria tablets in the condensation drain pan.
          </p>
          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            <SignatureLine label="Signature:" dataUrl={payload?.signatureDataUrl} />
            <RuleField label="Date:" value={displayDate} uppercase={false} />
          </div>
        </section>

        <section className="mt-10 border border-neutral-400 px-4 py-8 md:px-6">
          <p className="text-center text-sm font-bold uppercase">
            If a licensed contractor performed the work, please have him complete the information
            below:
          </p>

          <div className="mx-auto mt-8 max-w-md space-y-4">
            <RuleField
              label="Company:"
              value="HIGH LIFE - highlifeac@gmail.com - 727-692-6024"
            />
            <RuleField
              label="Lic#:"
              narrow
              className="max-w-xs"
              value="CAC1816420"
            />
            <RuleField label="Date:" narrow className="max-w-xs" value={displayDate} uppercase={false} />
          </div>

          <div className="mt-10">
            <p className="font-bold">Work performed:</p>
            <div className="mt-2 min-h-[1.5rem] border-b border-black py-1">
              {payload?.work ?? ""}
            </div>
            <div className="mt-4 min-h-[1.5rem] border-b border-black py-1" />
            <div className="mt-4 min-h-[1.5rem] border-b border-black py-1" />
          </div>

          <div className="mt-10 space-y-6">
            <SignatureLine
              label="Signature of contractor:"
              dataUrl={payload?.signatureDataUrl}
            />
            <RuleField label="Date:" narrow value={displayDate} uppercase={false} />
          </div>
        </section>

        <footer className="mt-12 space-y-6 border-t border-neutral-300 pt-8 text-sm leading-relaxed">
          <p className="text-center font-bold underline">
            Clogged Air Conditioning drain lines are one of the major causes of water damage at
            Redington Towers. We cannot stress enough the importance of having this service done on
            a yearly basis.
          </p>
          <p className="text-justify">
            Return form to: Diana Campbell, property manager, on-site, by e-mail to{" "}
            <a
              href="mailto:Redington@pbmfla.com"
              className="text-inherit underline decoration-black/50 underline-offset-2"
            >
              Redington@pbmfla.com
            </a>{" "}
            or by US mail to: PBM, 10033 Dr. MLK Jr. St. N., Suite 300, St. Petersburg, FL 33716
          </p>
        </footer>
        </article>

        <aside className="w-full shrink-0 lg:sticky lg:top-6 lg:w-64 print:hidden">
          <div className="rounded border border-neutral-300 bg-white p-4 shadow-sm">
            <label htmlFor="email-to" className="block text-sm font-bold text-neutral-900">
              Email to:
            </label>
            <input
              id="email-to"
              type="email"
              name="emailTo"
              value={emailTo}
              onChange={(e) => setEmailTo(e.target.value)}
              placeholder="recipient@example.com"
              autoComplete="email"
              className="mt-2 w-full border border-neutral-800 bg-white px-3 py-2 text-sm text-neutral-900 shadow-sm focus:border-neutral-950 focus:outline-none focus:ring-1 focus:ring-neutral-950"
            />
            <button
              type="button"
              onClick={() => void handleSendEmail()}
              disabled={!emailTo.trim() || sendBusy}
              className="mt-3 w-full rounded bg-neutral-900 px-3 py-2 text-sm font-medium text-white hover:bg-neutral-800 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {sendBusy ? "Preparing PDF…" : "Send"}
            </button>
          </div>
        </aside>
      </div>
    </div>
  )
}
