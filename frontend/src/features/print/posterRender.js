// =========================
// MESIN GAMBAR POSTER (canvas)
// Satu desain vintage, dua bahasa. Tata letak dirancang pada kanvas dasar 1240 x 1748 (rasio A5),
// lalu diskalakan ke resolusi tujuan (A5 300 dpi = 1748 x 2480, atau gambar WA).
// Foto diolah otomatis: potong sesuai titik fokus -> hitam putih -> sepia -> butiran film -> bingkai retak.
// =========================
import QRCode from 'qrcode'
import { coupleLine, posterDateLine, vPOSTER_TEXT } from './posterAssets.js'

export const nBASE_W = 1240
export const nBASE_H = 1748
const sINK = '#231a12'
const sFRAME = '#1d1712'

// Acak yang bisa diulang (poster yang sama selalu terlihat sama)
function rng(nSeed) {
  let n = nSeed >>> 0
  return () => {
    n = (n + 0x6d2b79f5) >>> 0
    let t = n
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function spaced(ctx, sText, x, y, nSpacing, sAlign = 'center') {
  const aCh = [...sText]
  const nW = aCh.reduce((n, c) => n + ctx.measureText(c).width, 0) + nSpacing * (aCh.length - 1)
  let nX = sAlign === 'center' ? x - nW / 2 : sAlign === 'right' ? x - nW : x
  ctx.textAlign = 'left'
  for (const c of aCh) {
    ctx.fillText(c, nX, y)
    nX += ctx.measureText(c).width + nSpacing
  }
  return nW
}

// Perkecil ukuran font sampai teks muat di lebar tertentu
function fitFont(ctx, sText, sFamily, nSize, nMaxW, nSpacingEm = 0, nMin = 18) {
  for (let n = nSize; n >= nMin; n -= 2) {
    ctx.font = `${sFamily.replace('{s}', n)}`
    const nW = [...sText].reduce((a, c) => a + ctx.measureText(c).width, 0) + n * nSpacingEm * (sText.length - 1)
    if (nW <= nMaxW) return n
  }
  return nMin
}

function drawPaper(ctx, nW, nH, fRand) {
  const g = ctx.createRadialGradient(nW / 2, nH * 0.45, 50, nW / 2, nH * 0.45, nH * 0.75)
  g.addColorStop(0, '#ecdcb8'); g.addColorStop(0.55, '#e2cb9c'); g.addColorStop(1, '#c9a873')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, nW, nH)
  // noda samar
  for (const [x, y, r] of [[0.12, 0.18, 0.22], [0.88, 0.7, 0.25], [0.3, 0.92, 0.2], [0.75, 0.15, 0.12]]) {
    const s = ctx.createRadialGradient(nW * x, nH * y, 0, nW * x, nH * y, nW * r)
    s.addColorStop(0, 'rgba(120,80,30,.16)'); s.addColorStop(1, 'rgba(120,80,30,0)')
    ctx.fillStyle = s
    ctx.fillRect(0, 0, nW, nH)
  }
  // serat kertas: titik-titik halus
  for (let i = 0; i < 9000; i++) {
    ctx.fillStyle = `rgba(${fRand() < 0.5 ? '90,62,30' : '255,245,225'},${0.05 + fRand() * 0.08})`
    ctx.fillRect(fRand() * nW, fRand() * nH, 1 + fRand() * 2.2, 1 + fRand() * 2.2)
  }
}

// Judul besar bertekstur: huruf digambar lalu "dikikis" bintik acak
function drawDistressed(ctx, sText, nCx, nY, nSize, fRand) {
  const c = document.createElement('canvas')
  const nPad = 20
  ctx.font = `${nSize}px PosterRye`
  const nW = Math.ceil(ctx.measureText(sText).width + nSize * 0.04 * sText.length + nPad * 2)
  const nH = Math.ceil(nSize * 1.25)
  c.width = nW; c.height = nH
  const x = c.getContext('2d')
  x.font = `${nSize}px PosterRye`
  x.fillStyle = sINK
  x.textBaseline = 'alphabetic'
  spaced(x, sText, nW / 2, nSize * 0.95, nSize * 0.04)
  x.globalCompositeOperation = 'destination-out'
  for (let i = 0; i < nW * nH / 120; i++) {
    x.globalAlpha = 0.4 + fRand() * 0.6
    x.beginPath()
    x.arc(fRand() * nW, fRand() * nH, 0.6 + fRand() * fRand() * 3.2, 0, Math.PI * 2)
    x.fill()
  }
  ctx.drawImage(c, nCx - nW / 2, nY - nSize * 0.95)
}

// Foto: isi bingkai (cover) dengan titik fokus, sepia + butiran + bingkai retak. nScale = resolusi tujuan
function drawPhoto(ctx, vImg, vFocus, nX, nY, nW, nH, nScale, fRand) {
  const c = document.createElement('canvas')
  c.width = Math.round(nW * nScale); c.height = Math.round(nH * nScale)
  const x = c.getContext('2d')
  if (vImg) {
    const nR = Math.max(c.width / vImg.naturalWidth, c.height / vImg.naturalHeight)
    const nDw = vImg.naturalWidth * nR
    const nDh = vImg.naturalHeight * nR
    const nOx = Math.min(0, Math.max(c.width - nDw, c.width / 2 - (vFocus.nX / 100) * nDw))
    const nOy = Math.min(0, Math.max(c.height - nDh, c.height / 2 - (vFocus.nY / 100) * nDh))
    x.drawImage(vImg, nOx, nOy, nDw, nDh)
    const vData = x.getImageData(0, 0, c.width, c.height)
    const a = vData.data
    for (let i = 0; i < a.length; i += 4) {
      let l = (0.299 * a[i] + 0.587 * a[i + 1] + 0.114 * a[i + 2]) / 255
      l = Math.min(1, Math.max(0, (l - 0.5) * 1.15 + 0.5 + (fRand() - 0.5) * 0.07))   // kontras + butiran
      a[i] = 38 + l * 198; a[i + 1] = 28 + l * 196; a[i + 2] = 20 + l * 180            // sepia
    }
    x.putImageData(vData, 0, 0)
  } else {
    x.fillStyle = '#d9c9a8'; x.fillRect(0, 0, c.width, c.height)
    x.fillStyle = '#8a7352'; x.font = `${40 * nScale}px PosterSerif`; x.textAlign = 'center'
    x.fillText('Foto berdua belum diunggah', c.width / 2, c.height / 2)
  }
  // bingkai retak: bintik gelap rapat di tepi, makin jarang ke dalam
  x.fillStyle = sFRAME
  const nEdge = Math.min(c.width, c.height) * 0.12
  for (let i = 0; i < 2600; i++) {
    const nSide = Math.floor(fRand() * 4)
    const d = Math.pow(fRand(), 2.4) * nEdge
    const t = fRand()
    const px = nSide === 0 ? t * c.width : nSide === 1 ? c.width - d : nSide === 2 ? t * c.width : d
    const py = nSide === 0 ? d : nSide === 1 ? t * c.height : nSide === 2 ? c.height - d : t * c.height
    x.beginPath()
    x.arc(px, py, (0.6 + fRand() * 3.4) * nScale * (1 - d / nEdge + 0.2), 0, Math.PI * 2)
    x.fill()
  }
  ctx.drawImage(c, nX, nY, nW, nH)
}

async function drawQr(ctx, sUrl, nX, nY, nSize) {
  const c = document.createElement('canvas')
  await QRCode.toCanvas(c, sUrl, { errorCorrectionLevel: 'M', margin: 1, width: nSize * 3, color: { dark: '#241c14', light: '#f6eedc' } })
  ctx.drawImage(c, nX, nY, nSize, nSize)
}

/**
 * Gambar satu poster ke canvas.
 * vOpt: { vCfg, vCouples, vGuest, sLang ('EN'|'ID'), vImg (Image|null), vFocus {nX,nY}, sLink, nWidth,
 *         vStamp (Image stempel VIP|null): digambar hanya bila vGuest.Vip }
 */
export async function renderPoster({ vCfg, vCouples, vGuest, sLang = 'EN', vImg, vFocus = { nX: 50, nY: 30 }, sLink, nWidth = 1748, vStamp = null }) {
  const T = vPOSTER_TEXT[sLang] || vPOSTER_TEXT.EN
  const nScale = nWidth / nBASE_W
  const c = document.createElement('canvas')
  c.width = nWidth; c.height = Math.round(nBASE_H * nScale)
  const ctx = c.getContext('2d')
  ctx.scale(nScale, nScale)
  const fRand = rng(vGuest?.GuestId || 7)
  const nL = 96
  const nR = nBASE_W - 96
  const nCx = nBASE_W / 2
  ctx.textBaseline = 'alphabetic'

  drawPaper(ctx, nBASE_W, nBASE_H, rng(11))
  ctx.fillStyle = sINK
  ctx.font = '54px PosterRye'
  spaced(ctx, T.sTop, nCx, 128, 54 * 0.16)
  ctx.fillRect(nL, 150, nR - nL, 5)
  const nBig = fitFont(ctx, T.sBig, '{s}px PosterRye', 188, nR - nL - 20, 0.04, 90)
  drawDistressed(ctx, T.sBig, nCx, 150 + 20 + nBig * 0.9, nBig, rng(23))
  const nRule2 = 150 + 20 + nBig * 0.9 + 30
  ctx.fillStyle = sINK
  ctx.fillRect(nL, nRule2, nR - nL, 5)
  const nSub = fitFont(ctx, T.sSub, '{s}px PosterRye', 34, nR - nL, 0.12, 20)
  ctx.font = `${nSub}px PosterRye`
  spaced(ctx, T.sSub, nCx, nRule2 + 52, nSub * 0.12)

  // bingkai foto + pita nama
  const nFy = nRule2 + 80
  ctx.fillStyle = sFRAME
  ctx.fillRect(nL, nFy, nR - nL, 26 + 590 + 150)
  drawPhoto(ctx, vImg, vFocus, nL + 26, nFy + 26, nR - nL - 52, 590, nScale, fRand)
  const aNames = coupleLine(vCouples)
  ctx.fillStyle = '#efe4cc'
  ctx.font = '700 84px PosterSC'
  const nNameY = nFy + 26 + 590 + 82
  const sA = aNames[0] || 'ANTI'
  const sB = aNames[1] || 'ASEP'
  const nWa = ctx.measureText(sA).width + 84 * 0.08 * sA.length
  const nWb = ctx.measureText(sB).width + 84 * 0.08 * sB.length
  ctx.font = '62px PosterRye'
  const nAmp = ctx.measureText('&').width + 30
  let nX = nCx - (nWa + nAmp + nWb) / 2
  ctx.font = '700 84px PosterSC'
  spaced(ctx, sA, nX, nNameY, 84 * 0.08, 'left'); nX += nWa
  ctx.font = '62px PosterRye'; ctx.fillStyle = '#d9c08f'
  ctx.fillText('&', nX + 15, nNameY - 6); nX += nAmp
  ctx.font = '700 84px PosterSC'; ctx.fillStyle = '#efe4cc'
  spaced(ctx, sB, nX, nNameY, 84 * 0.08, 'left')
  ctx.font = '600 34px PosterSC'
  spaced(ctx, T.sTag, nCx, nNameY + 50, 34 * 0.3)
  if (vGuest?.Vip && vStamp) drawStamp(ctx, vStamp, nR - 26 - 200, nFy + 26 + 105)

  // Kepada Yth. / TO: + nama tamu (otomatis mengecil bila panjang)
  const nToY = nFy + 26 + 590 + 150 + 76
  ctx.fillStyle = sINK
  ctx.font = '40px PosterRye'
  ctx.textAlign = 'left'
  ctx.fillText(T.sTo, nL, nToY)
  const nToW = ctx.measureText(T.sTo).width + 20
  const sGuest = vGuest?.FullName || '................................'
  const nGs = fitFont(ctx, sGuest, '700 {s}px PosterSC', 46, nR - nL - nToW - 10, 0, 24)
  ctx.font = `700 ${nGs}px PosterSC`
  ctx.fillText(sGuest, nL + nToW + 6, nToY)
  ctx.fillRect(nL + nToW, nToY + 12, nR - nL - nToW, 3)

  const sDate = posterDateLine(vCfg, sLang)
  const nDs = fitFont(ctx, sDate, '{s}px PosterRye', 38, nR - nL, 0.06, 22)
  ctx.font = `${nDs}px PosterRye`
  spaced(ctx, sDate, nCx, nToY + 78, nDs * 0.06)

  // bawah: QR kiri + gedung kanan
  const nQy = nToY + 130
  const nQw = 220
  ctx.fillStyle = 'rgba(246,238,220,.9)'
  ctx.strokeStyle = sINK; ctx.lineWidth = 4
  roundRect(ctx, nL, nQy, nQw, nQw + 34, 18); ctx.fill(); ctx.stroke()
  await drawQr(ctx, sLink || 'https://example.com', nL + 14, nQy + 26, nQw - 28)
  ctx.fillStyle = '#e6d2a8'
  ctx.font = '28px PosterRye'
  const nScanW = ctx.measureText(T.sScan).width + 22
  ctx.fillRect(nL + nQw / 2 - nScanW / 2, nQy - 18, nScanW, 34)
  ctx.fillStyle = sINK
  ctx.textAlign = 'center'
  ctx.fillText(T.sScan, nL + nQw / 2, nQy + 8)
  ctx.font = '17px PosterSerif'
  ctx.fillText(T.sScanSub, nL + nQw / 2, nQy + nQw + 22)

  const nVx = (nL + nQw + 34 + nR) / 2
  const nVw = nR - (nL + nQw + 34)
  ctx.font = '700 32px PosterSerif'
  const sVenue = (vCfg.VenueName || 'Nama gedung').toUpperCase()
  const nVs = fitFont(ctx, sVenue, '700 {s}px PosterSerif', 32, nVw, 0.06, 20)
  ctx.font = `700 ${nVs}px PosterSerif`
  spaced(ctx, sVenue, nVx, nQy + 90, nVs * 0.06)
  ctx.font = '27px PosterSerif'
  const aAddr = wrap(ctx, vCfg.VenueAddr || '', nVw).slice(0, 3)
  aAddr.forEach((s, i) => { ctx.textAlign = 'center'; ctx.fillText(s, nVx, nQy + 132 + i * 36) })
  ctx.font = 'italic 23px PosterSerif'
  ctx.fillStyle = '#4a3a28'
  ctx.textAlign = 'center'
  ctx.fillText(T.sNote, nVx, nQy + 150 + aAddr.length * 36)
  return c
}

// Stempel VIP di sudut kanan atas foto: lebih panjang dari aslinya, miring ±16 derajat, boleh menimpa bingkai
function drawStamp(ctx, vStamp, nCx, nCy) {
  const nW = 430
  const nH = (nW * vStamp.naturalHeight) / vStamp.naturalWidth / 1.18
  ctx.save()
  ctx.translate(nCx, nCy)
  ctx.rotate((-16 * Math.PI) / 180)
  ctx.globalAlpha = 0.93
  ctx.drawImage(vStamp, -nW / 2, -nH / 2, nW, nH)
  ctx.restore()
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r)
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r)
  ctx.closePath()
}

function wrap(ctx, sText, nMax) {
  const aOut = []
  let sLine = ''
  for (const w of sText.split(/\s+/).filter(Boolean)) {
    const sTry = sLine ? `${sLine} ${w}` : w
    if (ctx.measureText(sTry).width > nMax && sLine) { aOut.push(sLine); sLine = w } else sLine = sTry
  }
  if (sLine) aOut.push(sLine)
  return aOut
}
