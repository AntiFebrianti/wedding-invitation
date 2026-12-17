// =========================
// CAP KECIL DI FOTO TAMU: "Anti & Asep" + tanggal pernikahan, di tengah bawah, putih agak transparan
// di atas pita hitam transparan selebar foto (tepi atas-bawah memudar) agar tetap terbaca di foto yang terang
// Font sama dengan kartu QR meja (PosterSerif miring + PosterSC). Ukuran mengikuti sisi pendek foto.
// - Foto digambar ulang di kanvas (orientasi EXIF dipakai otomatis), sisi terpanjang maks 3200 px, JPEG 85%
//   (±1,5–2 MB: unggah ±2-3x lebih cepat dari 4000 px/92%, tetap cukup untuk cetak s.d. 10R)
// - Foto HEIC/HEIF yang tidak bisa dibaca browser (mis. foto iPhone di Chrome Android/Windows) diubah dulu ke JPEG
//   dengan heic-to (±1 MB, hanya diunduh bila benar-benar ada foto HEIC). Bila tetap gagal, foto dikirim apa adanya.
// =========================
import { loadPosterFonts } from '../print/posterAssets.js'

const nMAX_PX = 3200
const nQUALITY = 0.85

// Muat font cap lebih awal (saat halaman album dibuka) agar foto pertama tidak menunggu
export const preloadStamp = () => loadPosterFonts().catch(() => {})

function spaced(ctx, sText, x, y, nSp) {
  const aCh = [...sText]
  const nW = aCh.reduce((n, c) => n + ctx.measureText(c).width, 0) + nSp * (aCh.length - 1)
  let nX = x - nW / 2
  for (const c of aCh) { ctx.fillText(c, nX, y); nX += ctx.measureText(c).width + nSp }
}

const isHeic = (vFile) => /hei[cf]/i.test(vFile.type) || /\.hei[cf]$/i.test(vFile.name || '')

// Baca foto jadi bitmap; HEIC yang tidak didukung browser diubah dulu ke JPEG
export async function decode(vFile) {
  try { return await createImageBitmap(vFile) } catch { /* format tidak didukung browser */ }
  if (!isHeic(vFile)) return null
  try {
    const { heicTo } = await import('heic-to/csp')
    return await createImageBitmap(await heicTo({ blob: vFile, type: 'image/jpeg', quality: 0.95 }))
  } catch {
    return null
  }
}

export async function stampPhoto(vFile, { sNames, sDate }) {
  if (!sNames) return null
  const vBmp = await decode(vFile)
  if (!vBmp) return null
  await loadPosterFonts().catch(() => {})
  const k = Math.min(1, nMAX_PX / Math.max(vBmp.width, vBmp.height))
  const w = Math.round(vBmp.width * k)
  const h = Math.round(vBmp.height * k)
  const c = document.createElement('canvas')
  c.width = w; c.height = h
  const ctx = c.getContext('2d')
  ctx.drawImage(vBmp, 0, 0, w, h)
  vBmp.close?.()

  const u = Math.min(w, h)
  const nName = Math.round(u * 0.042)
  const nDate = Math.round(u * 0.019)
  const yDate = h - u * 0.04
  const yName = yDate - nDate * 1.9
  // pita gelap di belakang tulisan: dari atas nama s/d bawah tanggal, tepinya memudar
  const yTop = yName - nName * 1.5
  const yBot = sDate ? yDate + nDate * 1.6 : yName + nName * 0.8
  const vBand = ctx.createLinearGradient(0, yTop, 0, yBot)
  vBand.addColorStop(0, 'rgba(0,0,0,0)')
  vBand.addColorStop(0.22, 'rgba(0,0,0,.42)')
  vBand.addColorStop(0.78, 'rgba(0,0,0,.42)')
  vBand.addColorStop(1, 'rgba(0,0,0,0)')
  ctx.fillStyle = vBand
  ctx.fillRect(0, yTop, w, yBot - yTop)

  ctx.textAlign = 'left'
  ctx.textBaseline = 'alphabetic'
  ctx.shadowColor = 'rgba(0,0,0,.45)'
  ctx.shadowBlur = u * 0.012
  ctx.fillStyle = 'rgba(255,255,255,.9)'
  ctx.font = `italic 400 ${nName}px PosterSerif, Georgia, serif`
  ctx.fillText(sNames, (w - ctx.measureText(sNames).width) / 2, yName)
  if (sDate) {
    ctx.font = `600 ${nDate}px PosterSC, Georgia, serif`
    spaced(ctx, sDate.toUpperCase(), w / 2, yDate, nDate * 0.22)
  }
  const vBlob = await new Promise((r) => c.toBlob(r, 'image/jpeg', nQUALITY))
  c.width = 0
  return vBlob
}
