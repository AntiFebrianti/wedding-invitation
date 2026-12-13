// =========================
// KARTU QR MEJA TAMU (canvas, rasio A5): foto berdua + nama + QR album
// Tata letak dirancang pada kanvas dasar 1240 x 1748 lalu diskalakan (A5 300 dpi = 1748 x 2480).
// Foto memakai "Foto poster" (Undangan Cetak) beserta titik fokusnya; bila kosong, foto sampul pertama.
// Dimuat hanya saat admin menekan tombol cetak (font & jsPDF tidak ikut ke halaman lain).
// =========================
import QRCode from 'qrcode'
import { baseUrl, cdn, readFocus } from '../../shared/media.js'
import { loadImage, loadPosterFonts } from '../print/posterAssets.js'
import { buildPosterPdf } from '../print/posterPdf.js'

const W = 1240
const H = 1748
const sINK = '#2b2118'
const sACC = '#8a6a3f'
const aDAY = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu']
const aMON = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember']

function dateText(sDate) {
  if (!sDate) return ''
  const [y, m, d] = sDate.split('-').map(Number)
  return `${aDAY[new Date(y, m - 1, d).getDay()]}, ${d} ${aMON[m - 1]} ${y}`
}

function spaced(ctx, sText, x, y, nSp) {
  const aCh = [...sText]
  const nW = aCh.reduce((n, c) => n + ctx.measureText(c).width, 0) + nSp * (aCh.length - 1)
  let nX = x - nW / 2
  ctx.textAlign = 'left'
  for (const c of aCh) { ctx.fillText(c, nX, y); nX += ctx.measureText(c).width + nSp }
  ctx.textAlign = 'center'
}

function fit(ctx, sText, sFont, nSize, nMax) {
  let n = nSize
  for (; n > 24; n -= 2) { ctx.font = sFont.replace('{s}', n); if (ctx.measureText(sText).width <= nMax) break }
  return n
}

// Polaroid miring: foto mengisi bingkai mengikuti titik fokus
function drawPolaroid(ctx, vImg, vFocus, cx, cy, w, h, nDeg) {
  ctx.save()
  ctx.translate(cx, cy); ctx.rotate((nDeg * Math.PI) / 180)
  ctx.shadowColor = 'rgba(60,40,20,.28)'; ctx.shadowBlur = 30; ctx.shadowOffsetY = 12
  ctx.fillStyle = '#fffdf8'; ctx.fillRect(-w / 2, -h / 2, w, h)
  ctx.shadowColor = 'transparent'
  const p = 34
  const pw = w - p * 2
  const ph = h - p - 120
  ctx.save()
  ctx.beginPath(); ctx.rect(-w / 2 + p, -h / 2 + p, pw, ph); ctx.clip()
  if (vImg) {
    const r = Math.max(pw / vImg.naturalWidth, ph / vImg.naturalHeight)
    const dw = vImg.naturalWidth * r
    const dh = vImg.naturalHeight * r
    const ox = Math.min(0, Math.max(pw - dw, pw / 2 - (vFocus.nX / 100) * dw))
    const oy = Math.min(0, Math.max(ph - dh, ph / 2 - (vFocus.nY / 100) * dh))
    ctx.drawImage(vImg, -w / 2 + p + ox, -h / 2 + p + oy, dw, dh)
  } else {
    ctx.fillStyle = '#e8dcc6'; ctx.fillRect(-w / 2 + p, -h / 2 + p, pw, ph)
    ctx.fillStyle = sACC; ctx.font = '36px PosterSerif'; ctx.textAlign = 'center'
    ctx.fillText('Foto berdua belum diunggah', 0, -h / 2 + p + ph / 2)
  }
  ctx.restore()
  ctx.restore()
}

export async function renderAlbumCard({ vCard, sLink, vImg, vFocus, nWidth = 1748 }) {
  await loadPosterFonts()
  const k = nWidth / W
  const c = document.createElement('canvas')
  c.width = nWidth; c.height = Math.round(H * k)
  const ctx = c.getContext('2d')
  ctx.scale(k, k)
  ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'

  // kertas krem + bingkai ganda
  const g = ctx.createLinearGradient(0, 0, 0, H)
  g.addColorStop(0, '#fbf6ec'); g.addColorStop(1, '#f1e6d2')
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H)
  ctx.strokeStyle = sACC; ctx.lineWidth = 3; ctx.strokeRect(46, 46, W - 92, H - 92)
  ctx.lineWidth = 1.5; ctx.strokeRect(62, 62, W - 124, H - 124)

  ctx.fillStyle = sINK
  ctx.font = 'italic 700 86px PosterSerif'
  ctx.fillText('Abadikan momen', W / 2, 190)
  ctx.fillText('di acara kami!', W / 2, 282)

  drawPolaroid(ctx, vImg, vFocus, W / 2, 640, 600, 620, -2.5)

  ctx.fillStyle = sACC; ctx.font = '600 34px PosterSC'
  spaced(ctx, 'SELAMAT DATANG DI PERNIKAHAN', W / 2, 1035, 6)
  ctx.fillStyle = sINK
  const sNames = `${vCard.Bride || 'Mempelai'} & ${vCard.Groom || 'Mempelai'}`
  fit(ctx, sNames, 'italic 400 {s}px PosterSerif', 100, W - 220)
  ctx.fillText(sNames, W / 2, 1135)
  const sDate = dateText(vCard.EventDate)
  if (sDate) { ctx.fillStyle = sACC; ctx.font = '400 32px PosterSerif'; ctx.fillText(sDate, W / 2, 1192) }

  // QR di kotak putih
  const q = 290
  const qx = W / 2 - q / 2
  const qy = 1240
  ctx.fillStyle = '#ffffff'; ctx.fillRect(qx - 18, qy - 18, q + 36, q + 36)
  const vQr = document.createElement('canvas')
  await QRCode.toCanvas(vQr, sLink, { errorCorrectionLevel: 'M', margin: 0, width: q * 3, color: { dark: sINK, light: '#ffffff' } })
  ctx.drawImage(vQr, qx, qy, q, q)

  ctx.fillStyle = sINK; ctx.font = '700 36px PosterSC'
  spaced(ctx, 'SCAN & BAGIKAN FOTOMU', W / 2, 1605, 5)
  if (vCard.Hashtag) { ctx.fillStyle = sACC; ctx.font = '400 26px PosterSerif'; ctx.fillText(vCard.Hashtag, W / 2, 1648) }
  return c
}

// Muat foto (CORS Cloudinary) + titik fokus
export async function cardPhoto(sUrl) {
  if (!sUrl) return { vImg: null, vFocus: { nX: 50, nY: 30 } }
  const vFocus = readFocus(sUrl)
  try {
    return { vImg: await loadImage(cdn(baseUrl(sUrl), 1400)), vFocus }
  } catch {
    return { vImg: null, vFocus }
  }
}

function save(sHref, sName) {
  const a = document.createElement('a')
  a.href = sHref; a.download = sName
  document.body.appendChild(a); a.click(); a.remove()
}

// Ukuran cetak (rasio kartu = rasio kertas seri A). nPx = lebar gambar 300 dpi.
//   A6x4 : 4 kartu meja per A4 (standing akrilik A6)    A5x2 : 2 kartu per A4 mendatar
//   A4   : 1 poster per A4 (printer rumah, margin 8 mm)  A3   : poster A3 tanpa margin (percetakan)
const vPX = { A6x4: 1240, A5x2: 1748, A4: 2480, A3: 3508 }

export async function downloadCardPng(vCard, sLink, sSize = 'A5x2') {
  const { vImg, vFocus } = await cardPhoto(vCard.Photo)
  const c = await renderAlbumCard({ vCard, sLink, vImg, vFocus, nWidth: vPX[sSize] })
  const sName = sSize.slice(0, 2)
  // A3 cukup besar: JPEG 95% (file jauh lebih kecil dari PNG, kualitas cetak sama)
  if (sSize === 'A3') save(c.toDataURL('image/jpeg', 0.95), `poster-qr-album-${sName}.jpg`)
  else save(c.toDataURL('image/png'), `kartu-qr-album-${sName}.png`)
  c.width = 0
}

function marks(vPdf, x, y, w, h) {
  vPdf.setDrawColor(150); vPdf.setLineWidth(0.15)
  for (const [cx, cy, dx, dy] of [[x, y, -1, -1], [x + w, y, 1, -1], [x, y + h, -1, 1], [x + w, y + h, 1, 1]]) {
    vPdf.line(cx + dx, cy, cx + dx * 4, cy)
    vPdf.line(cx, cy + dy, cx, cy + dy * 4)
  }
}

export async function downloadCardPdf(vCard, sLink, sSize = 'A5x2') {
  const { vImg, vFocus } = await cardPhoto(vCard.Photo)
  const render = (nPx) => renderAlbumCard({ vCard, sLink, vImg, vFocus, nWidth: nPx })
  if (sSize === 'A5x2') {
    const vPdf = await buildPosterPdf([1, 2], 'A5x2', (_, nPx) => render(nPx))
    vPdf.save('kartu-qr-album-A5-isi-2.pdf')
    return
  }
  const { jsPDF } = await import('jspdf')
  const nRatio = H / W
  const c = await render(vPX[sSize])
  const sImg = c.toDataURL('image/jpeg', 0.92)
  c.width = 0
  if (sSize === 'A6x4') {
    const vPdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4', compress: true })
    const nW = 97
    const nH = nW * nRatio
    for (let i = 0; i < 4; i += 1) {
      const x = (i % 2) * 105 + (105 - nW) / 2
      const y = Math.floor(i / 2) * 148.5 + (148.5 - nH) / 2
      vPdf.addImage(sImg, 'JPEG', x, y, nW, nH, 'kartu', 'FAST')
      marks(vPdf, x, y, nW, nH)
    }
    vPdf.setDrawColor(190); vPdf.setLineWidth(0.1); vPdf.setLineDashPattern([1.5, 1.5], 0)
    vPdf.line(105, 2, 105, 295); vPdf.line(2, 148.5, 208, 148.5)
    vPdf.save('kartu-meja-qr-album-A6-isi-4.pdf')
    return
  }
  const bA3 = sSize === 'A3'
  const vPdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: bA3 ? 'a3' : 'a4', compress: true })
  const nPageW = bA3 ? 297 : 210
  const nPageH = bA3 ? 420 : 297
  const nMargin = bA3 ? 0 : 8
  const nW = Math.min(nPageW - nMargin * 2, (nPageH - nMargin * 2) / nRatio)
  const nH = nW * nRatio
  const x = (nPageW - nW) / 2
  const y = (nPageH - nH) / 2
  vPdf.addImage(sImg, 'JPEG', x, y, nW, nH, undefined, 'FAST')
  if (!bA3) marks(vPdf, x, y, nW, nH)
  vPdf.save(`poster-qr-album-${sSize}.pdf`)
}
