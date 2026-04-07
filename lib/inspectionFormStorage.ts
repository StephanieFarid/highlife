export const INSPECTION_FORM_STORAGE_KEY = "highlife-inspection-form"

export type InspectionFormPayload = {
  name: string
  unit: string
  date: string
  work: string
  signatureDataUrl: string | null
}
