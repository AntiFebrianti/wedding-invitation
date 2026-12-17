// =========================
// TEMPLATE FOTO BERBINGKAI (digambar di kanvas, tanpa gambar template jadi)
// - 3 template: KORAN (Memory Report, foto otomatis hitam-putih), MINIMAL (bingkai hitam + AA), ELEGAN (ivory + garis emas + daun)
// - Portrait 2400x3200 / landscape 3200x2400, 1-3 kotak foto
// - Teks (nama, tanggal, hashtag) dari data admin; teks Inggris koran tetap
// - Satu fungsi gambar untuk pratinjau (kanvas kecil, ctx.scale) dan hasil akhir (ukuran penuh)
// =========================
export const aTEMPLATES = [['KORAN', 'Koran'], ['MINIMAL', 'Minimalis'], ['ELEGAN', 'Elegan']]
export const nU = 2400                                      // sisi pendek hasil (px)

export const frameSize = (bLand) => (bLand ? { w: 3200, h: 2400 } : { w: 2400, h: 3200 })

const sINK = '#1b1b1b'
const sNAVY = '#1f2a44'
const sGOLD = '#b08d57'

// Susunan kotak foto di dalam area: 2 = atas-bawah (portrait) / kiri-kanan (landscape);
// 3 = satu besar + dua kecil
function grid(a, n, bLand, g) {
  if (n === 1) return [a]
  if (n === 2) {
    if (bLand) { const w = (a.w - g) / 2; return [{ ...a, w }, { ...a, x: a.x + w + g, w }] }
    const h = (a.h - g) / 2
    return [{ ...a, h }, { ...a, y: a.y + h + g, h }]
  }
  if (bLand) {
    const w1 = (a.w - g) * 0.58
    const h2 = (a.h - g) / 2
    const x2 = a.x + w1 + g
    return [{ ...a, w: w1 }, { x: x2, y: a.y, w: a.w - w1 - g, h: h2 }, { x: x2, y: a.y + h2 + g, w: a.w - w1 - g, h: h2 }]
  }
  const h1 = (a.h - g) * 0.56
  const w2 = (a.w - g) / 2
  const y2 = a.y + h1 + g
  return [{ ...a, h: h1 }, { x: a.x, y: y2, w: w2, h: a.h - h1 - g }, { x: a.x + w2 + g, y: y2, w: w2, h: a.h - h1 - g }]
}

function spaced(ctx, s, x, y, nSp, sAlign = 'center') {
  const aCh = [...s]
  const nW = aCh.reduce((n, c) => n + ctx.measureText(c).width, 0) + nSp * (aCh.length - 1)
  let nX = sAlign === 'center' ? x - nW / 2 : x
  ctx.textAlign = 'left'
  for (const c of aCh) { ctx.fillText(c, nX, y); nX += ctx.measureText(c).width + nSp }
  return nW
}

// Perkecil font bila teks melebihi lebar maksimal
function fit(ctx, sFont, nSize, s, nMax, nSp = 0) {
  let n = nSize
  for (let i = 0; i < 12; i += 1) {
    ctx.font = sFont.replace('#', n)
    const w = ctx.measureText(s).width + nSp * (n / nSize) * ([...s].length - 1)
    if (w <= nMax) break
    n *= 0.92
  }
  return n
}

// Bintang kecil (✱) digambar sendiri: tidak semua font punya glyph-nya
function star(ctx, x, y, r) {
  ctx.save()
  ctx.lineWidth = r * 0.34
  ctx.lineCap = 'round'
  ctx.beginPath()
  for (let i = 0; i < 4; i += 1) {
    const t = (i * Math.PI) / 4
    ctx.moveTo(x - Math.cos(t) * r, y - Math.sin(t) * r)
    ctx.lineTo(x + Math.cos(t) * r, y + Math.sin(t) * r)
  }
  ctx.strokeStyle = ctx.fillStyle
  ctx.stroke()
  ctx.restore()
}

function cover(ctx, vImg, nW, nH, r) {
  const k = Math.max(r.w / nW, r.h / nH)
  ctx.drawImage(vImg, r.x + (r.w - nW * k) / 2, r.y + (r.h - nH * k) / 2, nW * k, nH * k)
}

// Foto di kotak: penuh (cover) x zoom, titik fokus (nX, nY 0..1) di tengah kotak, tidak pernah menyisakan celah
export function slotView(r, vSlot) {
  const nIw = vSlot.nW
  const nIh = vSlot.nH
  const k = Math.max(r.w / nIw, r.h / nIh) * (vSlot.nZoom || 1)
  const w = nIw * k
  const h = nIh * k
  const x = Math.min(r.x, Math.max(r.x + r.w - w, r.x + r.w / 2 - vSlot.nX * w))
  const y = Math.min(r.y, Math.max(r.y + r.h - h, r.y + r.h / 2 - vSlot.nY * h))
  return { x, y, w, h }
}

// Hitam-putih (template Koran): dibuat sekali per foto lalu disimpan di slot.
// Tidak memakai ctx.filter karena belum didukung semua browser HP (Safari).
function gray(vSrc) {
  const c = document.createElement('canvas')
  c.width = vSrc.width; c.height = vSrc.height
  const x = c.getContext('2d', { willReadFrequently: true })
  x.drawImage(vSrc, 0, 0)
  const v = x.getImageData(0, 0, c.width, c.height)
  const d = v.data
  for (let i = 0; i < d.length; i += 4) {
    const l = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]
    const y = Math.max(0, Math.min(255, (l - 128) * 1.12 + 128))   // sedikit lebih kontras, khas foto koran
    d[i] = y; d[i + 1] = y; d[i + 2] = y
  }
  x.putImageData(v, 0, 0)
  return c
}

function pick(vSlot, bFull, bGray) {
  if (!bGray) return bFull ? vSlot.vFull : vSlot.vPrev
  if (bFull) return (vSlot.vFullG ||= gray(vSlot.vFull))
  return (vSlot.vPrevG ||= gray(vSlot.vPrev))
}

function drawSlot(ctx, r, vSlot, bFull, bGray) {
  ctx.save()
  ctx.beginPath()
  ctx.rect(r.x, r.y, r.w, r.h)
  ctx.clip()
  if (vSlot?.vFull) {
    const v = slotView(r, vSlot)
    ctx.drawImage(pick(vSlot, bFull, bGray), v.x, v.y, v.w, v.h)
  } else {
    // kotak kosong (hanya terlihat di pratinjau; unggah butuh semua kotak terisi)
    ctx.fillStyle = 'rgba(120,120,120,.28)'
    ctx.fillRect(r.x, r.y, r.w, r.h)
    const n = Math.min(r.w, r.h) * 0.12
    ctx.fillStyle = 'rgba(60,60,60,.7)'
    ctx.fillRect(r.x + r.w / 2 - n, r.y + r.h / 2 - n * 0.09, n * 2, n * 0.18)
    ctx.fillRect(r.x + r.w / 2 - n * 0.09, r.y + r.h / 2 - n, n * 0.18, n * 2)
  }
  ctx.restore()
}

// ---------- KORAN: The Wedding News / MEMORY Report ----------
function koran(ctx, W, H, n, bLand, vT, vA) {
  const s = bLand ? 0.68 : 1
  const m = nU * 0.05
  const g = nU * 0.025
  cover(ctx, vA.vPaper, vA.vPaper.naturalWidth, vA.vPaper.naturalHeight, { x: 0, y: 0, w: W, h: H })
  ctx.fillStyle = sINK
  ctx.strokeStyle = sINK
  ctx.textBaseline = 'alphabetic'
  const rule = (y, nTh) => ctx.fillRect(m, y, W - m * 2, nTh)

  let y = m * 0.85
  rule(y, nU * 0.004); rule(y + nU * 0.008, nU * 0.0015)
  const fT = nU * 0.07 * s
  ctx.font = `${fT}px FrBlack, serif`
  const sTitle = 'The Wedding News'
  const nTw = ctx.measureText(sTitle).width
  y += nU * 0.012 + fT * 1.02
  ctx.textAlign = 'center'
  ctx.fillText(sTitle, W / 2, y)
  star(ctx, W / 2 - nTw / 2 - fT * 0.55, y - fT * 0.3, fT * 0.2)
  star(ctx, W / 2 + nTw / 2 + fT * 0.55, y - fT * 0.3, fT * 0.2)
  y += fT * 0.32
  rule(y, nU * 0.0015); rule(y + nU * 0.006, nU * 0.004)
  y += nU * 0.006 + nU * 0.004

  const fM = nU * 0.215 * s
  ctx.font = `${fM}px FrAnton, Impact, sans-serif`
  const vMm = ctx.measureText('MEMORY')
  const nSpM = fM * 0.035
  const nMw = vMm.width + nSpM * 5
  y += nU * 0.03 * s + (vMm.actualBoundingBoxAscent || fM * 0.8)
  spaced(ctx, 'MEMORY', W / 2, y, nSpM)
  const fR = nU * 0.12 * s
  ctx.font = `${fR}px FrScript, cursive`
  ctx.textAlign = 'right'
  ctx.lineJoin = 'round'
  ctx.lineWidth = fR * 0.1
  ctx.strokeStyle = '#efe7d6'
  ctx.strokeText('Report', W / 2 + nMw * 0.54, y + fR * 0.3)
  ctx.fillText('Report', W / 2 + nMw * 0.54, y + fR * 0.3)
  y += fR * 0.66 + nU * 0.012 * s

  const hB = nU * 0.058 * s
  ctx.fillRect(m, y, W - m * 2, hB)
  ctx.fillStyle = '#f4efe4'
  ctx.font = `700 ${hB * 0.4}px FrSans, sans-serif`
  const nBw = spaced(ctx, 'MOMENTS WORTH KEEPING', W / 2, y + hB * 0.64, hB * 0.12)
  star(ctx, W / 2 - nBw / 2 - hB * 0.6, y + hB / 2, hB * 0.16)
  star(ctx, W / 2 + nBw / 2 + hB * 0.6, y + hB / 2, hB * 0.16)
  const yTop = y + hB + g

  // kaki: pita hitam nama + tanggal & hashtag
  const fD = nU * 0.03 * s
  const yDate = H - m * 0.8
  const hF = nU * 0.085 * s
  const yBand = yDate - fD * 1.7 - hF
  ctx.fillStyle = sINK
  ctx.fillRect(m, yBand, W - m * 2, hF)
  ctx.fillStyle = '#f4efe4'
  ctx.font = `${hF * 0.62}px FrAnton, Impact, sans-serif`
  spaced(ctx, vT.sNames.toUpperCase(), W / 2, yBand + hF * 0.76, hF * 0.08)
  ctx.fillStyle = sINK
  ctx.font = `400 ${fD}px FrSans, sans-serif`
  spaced(ctx, [vT.sDate, vT.sTag].filter(Boolean).join('   •   '), W / 2, yDate, fD * 0.08)

  const aR = grid({ x: m, y: yTop, w: W - m * 2, h: yBand - g - yTop }, n, bLand, g)
  return { aR, fnEdge: (r) => { ctx.lineWidth = nU * 0.005; ctx.strokeStyle = sINK; ctx.strokeRect(r.x, r.y, r.w, r.h) } }
}

// ---------- MINIMALIS: putih, bingkai hitam, AA + teks kiri bawah ----------
function minimal(ctx, W, H, n, bLand, vT, vA) {
  const m = nU * 0.055
  const g = nU * 0.022
  const hT = nU * (bLand ? 0.17 : 0.2)
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, W, H)
  const aR = grid({ x: m, y: m, w: W - m * 2, h: H - m * 2 - hT }, n, bLand, g)

  const yT = H - m - hT + g * 1.4
  const hBlk = hT - g * 1.4
  const hMono = hBlk * 0.72
  const vMono = vA.vMonoDark
  const wMono = (hMono * vMono.width) / vMono.height
  ctx.drawImage(vMono, m, yT + (hBlk - hMono) / 2, wMono, hMono)
  const xL = m + wMono + nU * 0.035
  ctx.fillStyle = sINK
  ctx.fillRect(xL, yT + hBlk * 0.1, nU * 0.002, hBlk * 0.8)
  const xT = xL + nU * 0.035
  const fS = hBlk * 0.13
  const fN = hBlk * 0.27
  ctx.textAlign = 'left'
  ctx.textBaseline = 'alphabetic'
  ctx.fillStyle = '#555'
  ctx.font = `400 ${fS}px FrSans, sans-serif`
  ctx.fillText('The Wedding of', xT, yT + hBlk * 0.24)
  ctx.fillStyle = sINK
  ctx.font = `400 ${fN}px FrDisplay, Georgia, serif`
  ctx.fillText(vT.sNames, xT, yT + hBlk * 0.55)
  ctx.font = `400 ${fS}px FrSans, sans-serif`
  ctx.fillText(vT.sDate, xT, yT + hBlk * 0.76)
  if (vT.sTag) { ctx.font = `700 ${fS}px FrSans, sans-serif`; ctx.fillText(vT.sTag, xT, yT + hBlk * 0.95) }
  return { aR, fnEdge: (r) => { ctx.lineWidth = nU * 0.012; ctx.strokeStyle = '#111'; ctx.strokeRect(r.x, r.y, r.w, r.h) } }
}

// ---------- ELEGAN: ivory, garis emas, daun di sudut, nama navy ----------
function elegan(ctx, W, H, n, bLand, vT, vA) {
  const m = nU * 0.1
  const g = nU * 0.04
  const hT = nU * (bLand ? 0.2 : 0.23)
  ctx.fillStyle = '#fbf7ef'
  ctx.fillRect(0, 0, W, H)
  const vArea = { x: m, y: m, w: W - m * 2, h: H - m * 1.5 - hT }
  const aR = grid(vArea, n, bLand, g)

  ctx.textAlign = 'center'
  ctx.textBaseline = 'alphabetic'
  ctx.fillStyle = sNAVY
  const fN = fit(ctx, '#px FrScript, cursive', hT * 0.4, vT.sNames, W - m * 4)
  const yN = vArea.y + vArea.h + nU * 0.035 + fN * 0.75
  ctx.fillText(vT.sNames, W / 2, yN)
  ctx.fillStyle = sGOLD
  const fD = hT * 0.11
  const yD = yN + fN * 0.62
  ctx.font = `400 ${fD}px FrSerif, Georgia, serif`
  const nDw = spaced(ctx, vT.sDate.toUpperCase(), W / 2, yD, fD * 0.18)
  ctx.fillRect(W / 2 - nDw / 2 - fD * 3.2, yD - fD * 0.36, fD * 2.4, nU * 0.0018)
  ctx.fillRect(W / 2 + nDw / 2 + fD * 0.8, yD - fD * 0.36, fD * 2.4, nU * 0.0018)
  if (vT.sTag) { ctx.font = `400 ${fD * 0.95}px FrSerif, Georgia, serif`; spaced(ctx, vT.sTag, W / 2, yD + fD * 1.9, fD * 0.1) }

  const fnEdge = (r) => {
    const o = nU * 0.014
    ctx.lineWidth = nU * 0.003
    ctx.strokeStyle = sGOLD
    ctx.strokeRect(r.x - o, r.y - o, r.w + o * 2, r.h + o * 2)
  }
  // daun di sudut kiri atas & kanan bawah area foto (sudut kanan bawah = putar 180°)
  const fnAfter = () => {
    const vL = vA.vLeaf
    const w = nU * 0.19
    const h = (w * vL.naturalHeight) / vL.naturalWidth
    const corner = (x, y, nRot) => {
      ctx.save()
      ctx.translate(x, y)
      ctx.rotate(nRot)
      ctx.scale(-1, 1)   // batang di kanan bawah, daun mengarah ke kiri atas (keluar dari sudut)
      ctx.drawImage(vL, -w * 0.3, -h * 0.4, w, h)
      ctx.restore()
    }
    corner(vArea.x, vArea.y, 0)
    corner(vArea.x + vArea.w, vArea.y + vArea.h, Math.PI)
  }
  return { aR, fnEdge, fnAfter }
}

const vDRAW = { KORAN: koran, MINIMAL: minimal, ELEGAN: elegan }

// Gambar seluruh bingkai. aSlots[i] = { vFull, vPrev, nW, nH, nX, nY, nZoom } atau null.
// nScale: 1 = ukuran penuh; < 1 = pratinjau. Mengembalikan kotak foto (koordinat ukuran penuh) untuk sentuhan.
export function drawFrame(ctx, { sTpl, bLand, n, aSlots, vText, vAssets, nScale = 1 }) {
  const { w: W, h: H } = frameSize(bLand)
  ctx.save()
  ctx.scale(nScale, nScale)
  const { aR, fnEdge, fnAfter } = (vDRAW[sTpl] || koran)(ctx, W, H, n, bLand, vText, vAssets)
  aR.forEach((r, i) => { drawSlot(ctx, r, aSlots[i], nScale === 1, sTpl === 'KORAN'); fnEdge(r) })
  fnAfter?.()
  ctx.restore()
  return aR
}
