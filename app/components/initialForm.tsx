"use client"

import { INSPECTION_FORM_STORAGE_KEY, type InspectionFormPayload } from "@/lib/inspectionFormStorage"
import { useRouter } from "next/navigation"
import React, { useCallback, useEffect, useRef, useState } from "react"

export default function InitialForm() {
  const router = useRouter()
  const [name, setName] = useState("")
  const [unit, setUnit] = useState("")
  const [linesCleared, setLinesCleared] = useState("")
  const [date, setDate] = useState("")
  const [work, setWork] = useState("")

  const signatureContainerRef = useRef<HTMLDivElement>(null)
  const signatureCanvasRef = useRef<HTMLCanvasElement>(null)
  const drawingRef = useRef(false)
  const lastPointRef = useRef<{ x: number; y: number } | null>(null)

  const syncCanvasSize = useCallback(() => {
    const container = signatureContainerRef.current
    const canvas = signatureCanvasRef.current
    if (!container || !canvas) return

    const w = Math.max(1, Math.floor(container.clientWidth))
    const h = 160
    const dpr = window.devicePixelRatio || 1
    const nextW = Math.floor(w * dpr)
    const nextH = Math.floor(h * dpr)
    if (canvas.width === nextW && canvas.height === nextH) return

    canvas.width = nextW
    canvas.height = nextH
    canvas.style.width = `${w}px`
    canvas.style.height = `${h}px`

    const ctx = canvas.getContext("2d")
    if (!ctx) return
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.scale(dpr, dpr)
    ctx.lineCap = "round"
    ctx.lineJoin = "round"
    ctx.strokeStyle = "#171717"
    ctx.lineWidth = 2
  }, [])

  useEffect(() => {
    syncCanvasSize()
    const container = signatureContainerRef.current
    if (!container) return
    const ro = new ResizeObserver(() => syncCanvasSize())
    ro.observe(container)
    return () => ro.disconnect()
  }, [syncCanvasSize])

  const pointerOffset = useCallback((e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = signatureCanvasRef.current
    if (!canvas) return null
    const rect = canvas.getBoundingClientRect()
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    }
  }, [])

  const clearSignaturePad = useCallback(() => {
    const canvas = signatureCanvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext("2d")
    if (!ctx) return
    const dpr = window.devicePixelRatio || 1
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.lineCap = "round"
    ctx.lineJoin = "round"
    ctx.strokeStyle = "#171717"
    ctx.lineWidth = 2
  }, [])

  const onSignaturePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.button !== 0) return
    e.currentTarget.setPointerCapture(e.pointerId)
    const p = pointerOffset(e)
    if (!p) return
    drawingRef.current = true
    lastPointRef.current = p
  }

  const onSignaturePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current) return
    const p = pointerOffset(e)
    if (!p) return
    const canvas = signatureCanvasRef.current
    const ctx = canvas?.getContext("2d")
    const last = lastPointRef.current
    if (!ctx || !last) return
    ctx.beginPath()
    ctx.moveTo(last.x, last.y)
    ctx.lineTo(p.x, p.y)
    ctx.stroke()
    lastPointRef.current = p
  }

  const onSignaturePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId)
    }
    drawingRef.current = false
    lastPointRef.current = null
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const canvas = signatureCanvasRef.current
    let signatureDataUrl: string | null = null
    if (canvas && canvas.width > 0 && canvas.height > 0) {
      try {
        signatureDataUrl = canvas.toDataURL("image/png")
      } catch {
        signatureDataUrl = null
      }
    }
    const payload: InspectionFormPayload = {
      name,
      unit,
      date,
      work,
      signatureDataUrl,
    }
    try {
      sessionStorage.setItem(INSPECTION_FORM_STORAGE_KEY, JSON.stringify(payload))
    } catch {
      /* ignore quota / private mode */
    }
    router.push("/finalForm")
  }

  const fieldClass =
    "mt-1 w-full max-w-md rounded border border-neutral-300 bg-white px-3 py-2 text-neutral-900 shadow-sm focus:border-neutral-500 focus:outline-none focus:ring-1 focus:ring-neutral-500"

  return (
    <form className="flex flex-col gap-5 p-4" onSubmit={handleSubmit}>
      <div>
        <label htmlFor="name-input" className="block text-sm font-medium">
          Name
        </label>
        <input
          id="name-input"
          type="text"
          className={fieldClass}
          value={name}
          onChange={(e) => setName(e.target.value)}
          autoComplete="name"
        />
      </div>

      <div>
        <label htmlFor="unit-input" className="block text-sm font-medium">
          Unit number
        </label>
        <input
          id="unit-input"
          type="text"
          className={fieldClass}
          value={unit}
          onChange={(e) => setUnit(e.target.value)}
        />
      </div>

      <div>
        <label htmlFor="date-input" className="block text-sm font-medium">
          Date
        </label>
        <input
          id="date-input"
          type="date"
          className={fieldClass}
          value={date}
          onChange={(e) => setDate(e.target.value)}
        />
      </div>

      <div>
        <label htmlFor="work-input" className="block text-sm font-medium">
          Work performed
        </label>
        <input
          id="work-input"
          type="text"
          className={fieldClass}
          value={work}
          onChange={(e) => setWork(e.target.value)}
        />
      </div>

      <div>
        <label className="block text-sm font-medium">Signature of contractor</label>
        <p className="mt-1 text-sm text-neutral-600">Draw signature below</p>
        <div
          ref={signatureContainerRef}
          className="mt-1 w-full max-w-md rounded border border-neutral-300 bg-white shadow-sm"
        >
          <canvas
            ref={signatureCanvasRef}
            className="block w-full cursor-crosshair touch-none"
            onPointerDown={onSignaturePointerDown}
            onPointerMove={onSignaturePointerMove}
            onPointerUp={onSignaturePointerUp}
            onPointerCancel={onSignaturePointerUp}
          />
        </div>
        <button
          type="button"
          onClick={clearSignaturePad}
          className="mt-2 rounded border border-neutral-300 bg-neutral-50 px-3 py-1.5 text-sm text-neutral-700 hover:bg-neutral-100"
        >
          Clear drawing
        </button>
      </div>

      <button
        type="submit"
        className="mt-2 w-full max-w-md rounded bg-neutral-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-neutral-800"
      >
        Submit
      </button>
    </form>
  )
}
