/**
 * Renders a DOM node to a multi-page A4 PDF (client-only).
 */
export async function exportElementToPdfBlob(element: HTMLElement): Promise<Blob> {
  const [{ default: html2canvas }, jspdfMod] = await Promise.all([
    import("html2canvas"),
    import("jspdf/dist/jspdf.es.min.js"),
  ])
  const JsPDF = jspdfMod.default

  const canvas = await html2canvas(element, {
    scale: 2,
    useCORS: true,
    logging: false,
    backgroundColor: "#ffffff",
    // Tailwind v4 / modern CSS can emit `lab()` colors; html2canvas cannot parse them.
    onclone(clonedDocument, clonedElement) {
      const safe = clonedDocument.createElement("style")
      safe.textContent = `
        :where(*) {
          color: #171717 !important;
          -webkit-text-fill-color: #171717 !important;
          border-color: #171717 !important;
          background-color: #ffffff !important;
          box-shadow: none !important;
          outline-color: #171717 !important;
          text-decoration-color: #171717 !important;
          column-rule-color: #171717 !important;
        }
        :where(img) {
          background-color: transparent !important;
          -webkit-print-color-adjust: exact !important;
          print-color-adjust: exact !important;
        }
        :where(a) {
          text-decoration: underline !important;
        }
      `
      clonedDocument.head.appendChild(safe)

      const subtree = [clonedElement, ...clonedElement.querySelectorAll("*")]
      for (const node of subtree) {
        if (!(node instanceof HTMLElement)) continue
        if (node.tagName === "IMG") {
          node.style.setProperty("background-color", "transparent", "important")
          continue
        }
        node.style.setProperty("color", "#171717", "important")
        node.style.setProperty("border-color", "#171717", "important")
        node.style.setProperty("background-color", "#ffffff", "important")
        node.style.setProperty("box-shadow", "none", "important")
      }
    },
  })

  const pdf = new JsPDF({ orientation: "p", unit: "mm", format: "a4" })
  const pageWidth = pdf.internal.pageSize.getWidth()
  const pageHeight = pdf.internal.pageSize.getHeight()
  const imgData = canvas.toDataURL("image/png")
  const imgHeight = (canvas.height * pageWidth) / canvas.width

  let heightLeft = imgHeight
  let position = 0

  pdf.addImage(imgData, "PNG", 0, position, pageWidth, imgHeight)
  heightLeft -= pageHeight

  while (heightLeft > 0) {
    position = heightLeft - imgHeight
    pdf.addPage()
    pdf.addImage(imgData, "PNG", 0, position, pageWidth, imgHeight)
    heightLeft -= pageHeight
  }

  return pdf.output("blob")
}
