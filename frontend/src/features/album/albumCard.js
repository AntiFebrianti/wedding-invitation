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

export async function downloadCardPng(vCard, sLink) {
  const { vImg, vFocus } = await cardPhoto(vCard.Photo)
  const c = await renderAlbumCard({ vCard, sLink, vImg, vFocus, nWidth: 1748 })
  save(c.toDataURL('image/png'), 'kartu-qr-album-A5.png')
}

// A4 mendatar berisi 2 kartu A5 (tanda potong dari modul Undangan Cetak)
export async function downloadCardPdf(vCard, sLink) {
  const { vImg, vFocus } = await cardPhoto(vCard.Photo)
  const vPdf = await buildPosterPdf([1, 2], 'A5x2', (_, nPx) => renderAlbumCard({ vCard, sLink, vImg, vFocus, nWidth: nPx }))
  vPdf.save('kartu-qr-album-A4-isi-2.pdf')
}
