import { jsPDF } from 'jspdf'

function pageOptions(width: number, height: number) {
  // jsPDF otherwise defaults to portrait and clips wide images.
  return { format: [width, height], orientation: width > height ? 'landscape' as const : 'portrait' as const }
}

export function createImagePdf(width: number, height: number) {
  return new jsPDF({ unit: 'px', ...pageOptions(width, height), hotfixes: ['px_scaling'] })
}

export function addImagePage(pdf: jsPDF, width: number, height: number) {
  const { format, orientation } = pageOptions(width, height)
  pdf.addPage(format, orientation)
}

export { jsPDF }
