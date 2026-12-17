// =========================
// FOTO UNTUK BINGKAI: baca foto tamu (termasuk HEIC) lalu simpan 2 ukuran di memori
// - vFull : sisi terpanjang maks 2600 px (untuk hasil akhir; cukup untuk zoom di kotak 3200 px)
// - vPrev : maks 800 px (untuk pratinjau saat digeser/zoom agar tetap lancar di HP)
// Foto asli tidak disimpan/diunggah; yang diunggah hanya hasil gabungan (JPEG).
// =========================
import { decode } from './albumStamp.js'
import { drawFrame, frameSize } from './albumFrames.js'

const nFULL = 2600
const nPREV = 800

function shrink(vSrc, nW, nH, nMax) {
  const k = Math.min(1, nMax / Math.max(nW, nH))
  const c = document.createElement('canvas')
  c.width = Math.round(nW * k)
  c.height = Math.round(nH * k)
  const x = c.getContext('2d')
  x.imageSmoothingQuality = 'high'
  x.drawImage(vSrc, 0, 0, c.width, c.height)
  return c
}

export async function loadSlot(vFile) {
  const vBmp = await decode(vFile)
  if (!vBmp) throw new Error('Foto tidak bisa dibaca')
  const vFull = shrink(vBmp, vBmp.width, vBmp.height, nFULL)
  vBmp.close?.()
  const vPrev = shrink(vFull, vFull.width, vFull.height, nPREV)
  return { vFull, vPrev, nW: vFull.width, nH: vFull.height, nX: 0.5, nY: 0.5, nZoom: 1 }
}

// Lepas memori kanvas (penting di HP: 3 foto x 2600 px ± 80 MB)
export function freeSlot(v) {
  if (!v) return
  ;[v.vFull, v.vPrev, v.vFullG, v.vPrevG].forEach((c) => { if (c) c.width = 0 })
}

// Hasil akhir ukuran penuh -> File JPEG (±1,5–3 MB), siap masuk antrean unggah
export async function exportFrame(vOpt) {
  const { w, h } = frameSize(vOpt.bLand)
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  drawFrame(c.getContext('2d'), { ...vOpt, nScale: 1 })
  const vBlob = await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.88))
  c.width = 0
  if (!vBlob) throw new Error('Gagal membuat foto')
  const sStamp = new Date().toISOString().replace(/\D/g, '').slice(0, 14)
  return new File([vBlob], `bingkai-${vOpt.sTpl.toLowerCase()}-${sStamp}.jpg`, { type: 'image/jpeg' })
}
