// =========================
// PDF UNDANGAN CETAK (jsPDF)
// - 'A5x2': kertas A4 mendatar berisi 2 poster A5 + tanda potong (hemat kertas, printer rumah)
// - 'A4'  : 1 poster per kertas A4 tegak
// Printer rumah tidak bisa mencetak sampai tepi kertas, jadi poster diberi margin 5-8 mm.
// Poster digambar satu per satu agar memori HP/laptop tidak penuh.
// =========================
import { jsPDF } from 'jspdf'
import { nBASE_H, nBASE_W } from './posterRender.js'

const nRATIO = nBASE_H / nBASE_W

function cropMarks(vPdf, x, y, w, h) {
  vPdf.setDrawColor(150); vPdf.setLineWidth(0.15)
  const L = 4
  for (const [cx, cy, dx, dy] of [[x, y, -1, -1], [x + w, y, 1, -1], [x, y + h, -1, 1], [x + w, y + h, 1, 1]]) {
    vPdf.line(cx + dx * 1, cy, cx + dx * (1 + L), cy)
    vPdf.line(cx, cy + dy * 1, cx, cy + dy * (1 + L))
  }
}

/**
 * aItems: [{ vGuest, sLang }], fnRender(item, nWidthPx) -> Promise<canvas>, fnProgress(n, total)
 */
export async function buildPosterPdf(aItems, sMode, fnRender, fnProgress) {
  const bTwo = sMode === 'A5x2'
  const vPdf = new jsPDF({ orientation: bTwo ? 'landscape' : 'portrait', unit: 'mm', format: 'a4', compress: true })
  const nPageW = bTwo ? 297 : 210
  const nPageH = bTwo ? 210 : 297
  const nMargin = bTwo ? 6 : 8
  const nSlotW = bTwo ? nPageW / 2 : nPageW
  const nH = nPageH - nMargin * 2
  const nW = Math.min(nSlotW - nMargin * 2, nH / nRATIO)
  const nDrawH = nW * nRATIO
  const nPx = bTwo ? 1748 : 2480   // 300 dpi
  for (let i = 0; i < aItems.length; i++) {
    const nSlot = bTwo ? i % 2 : 0
    if (i > 0 && nSlot === 0) vPdf.addPage()
    const vCanvas = await fnRender(aItems[i], nPx)
    const x = nSlot * nSlotW + (nSlotW - nW) / 2
    const y = (nPageH - nDrawH) / 2
    vPdf.addImage(vCanvas.toDataURL('image/jpeg', 0.8), 'JPEG', x, y, nW, nDrawH, undefined, 'FAST')
    cropMarks(vPdf, x, y, nW, nDrawH)
    if (bTwo && nSlot === 0) {   // garis potong tengah
      vPdf.setDrawColor(190); vPdf.setLineWidth(0.1); vPdf.setLineDashPattern([1.5, 1.5], 0)
      vPdf.line(nPageW / 2, 2, nPageW / 2, nPageH - 2); vPdf.setLineDashPattern([], 0)
    }
    vCanvas.width = 0
    fnProgress?.(i + 1, aItems.length)
    await new Promise((r) => setTimeout(r, 0))   // beri napas ke browser (tampilan progres tetap jalan)
  }
  return vPdf
}
