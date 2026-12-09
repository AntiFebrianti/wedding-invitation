// =========================
// UNGGAH MEDIA KE CLOUDINARY (langsung dari browser)
// 1. Foto diperkecil dulu di browser (hemat kuota & undangan cepat dibuka)
// 2. Minta signature ke backend (/content/media-sign)
// 3. Kirim file ke Cloudinary -> dapat URL https
// =========================
import { apiFetch, ApiError } from './api.service.js'

export const nMAX_AUDIO_MB = 15

// Perkecil foto: sisi terpanjang maks. nMax px, JPEG kualitas nQuality
export function resizeImage(vFile, nMax = 1600, nQuality = 0.82) {
  return new Promise((resolve, reject) => {
    const vUrl = URL.createObjectURL(vFile)
    const vImg = new Image()
    vImg.onload = () => {
      const k = Math.min(1, nMax / Math.max(vImg.width, vImg.height))
      const vCanvas = document.createElement('canvas')
      vCanvas.width = Math.round(vImg.width * k)
      vCanvas.height = Math.round(vImg.height * k)
      vCanvas.getContext('2d').drawImage(vImg, 0, 0, vCanvas.width, vCanvas.height)
      URL.revokeObjectURL(vUrl)
      vCanvas.toBlob((vBlob) => (vBlob ? resolve(vBlob) : reject(new Error('Gagal memproses foto'))), 'image/jpeg', nQuality)
    }
    vImg.onerror = () => {
      URL.revokeObjectURL(vUrl)
      reject(new Error('File bukan gambar yang didukung'))
    }
    vImg.src = vUrl
  })
}

// sKind: 'photo' | 'music'. Mengembalikan URL https dari Cloudinary.
export async function uploadMedia(vFile, sKind, nMaxPx = 1600) {
  let vBody = vFile
  if (sKind === 'photo') {
    vBody = await resizeImage(vFile, nMaxPx)
  } else if (vFile.size > nMAX_AUDIO_MB * 1024 * 1024) {
    throw new ApiError(`File audio maksimal ${nMAX_AUDIO_MB} MB. Kompres dulu (mis. MP3 128 kbps).`, 400, null)
  }
  const vSign = await apiFetch('/content/media-sign', { sMethod: 'POST', vBody: { kind: sKind } })
  const vForm = new FormData()
  vForm.append('file', vBody, vFile.name || 'upload')
  vForm.append('api_key', vSign.ApiKey)
  vForm.append('timestamp', vSign.Timestamp)
  vForm.append('folder', vSign.Folder)
  vForm.append('signature', vSign.Signature)
  let vRes
  try {
    vRes = await fetch(`https://api.cloudinary.com/v1_1/${vSign.CloudName}/${vSign.ResourceType}/upload`, { method: 'POST', body: vForm })
  } catch {
    throw new ApiError('Gagal mengunggah. Periksa koneksi internet.', 0, null)
  }
  const vJson = await vRes.json().catch(() => ({}))
  if (!vRes.ok || !vJson.secure_url) throw new ApiError(vJson?.error?.message || 'Unggahan ditolak Cloudinary', vRes.status, null)
  return vJson.secure_url
}

// Foto Cloudinary diperkecil otomatis saat ditampilkan (w = lebar px). URL lain dikembalikan apa adanya.
// Titik fokus (#fp=..) ikut dipertahankan di akhir URL.
export function cdn(sUrl, nWidth = 900) {
  if (!sUrl || !sUrl.includes('/res.cloudinary.com/') || !sUrl.includes('/image/upload/')) return sUrl
  return sUrl.replace('/image/upload/', `/image/upload/f_auto,q_auto,w_${nWidth}/`)
}

// =========================
// TITIK FOKUS FOTO
// Disimpan di akhir URL: https://...jpg#fp=50,22  (x%, y% dari kiri-atas). Bagian # tidak dikirim ke server,
// jadi Cloudinary tetap menerima URL yang sama; semua bingkai (sampul 9:16, potret 3:4, galeri 1:1)
// memusatkan potongan ke titik ini lewat CSS object-position.
// Belum diatur -> sedikit di atas tengah (kepala biasanya di sepertiga atas foto).
// =========================
export const vFOCUS_DEFAULT = { nX: 50, nY: 30 }

export function readFocus(sUrl) {
  const m = /#fp=(\d{1,3}),(\d{1,3})$/.exec(sUrl || '')
  return m ? { nX: Math.min(100, Number(m[1])), nY: Math.min(100, Number(m[2])), bSet: true } : { ...vFOCUS_DEFAULT, bSet: false }
}

export const baseUrl = (sUrl) => (sUrl || '').replace(/#fp=.*$/, '')

export function withFocus(sUrl, vFocus) {
  return vFocus ? `${baseUrl(sUrl)}#fp=${Math.round(vFocus.nX)},${Math.round(vFocus.nY)}` : baseUrl(sUrl)
}

export function focusStyle(sUrl) {
  const f = readFocus(sUrl)
  return { objectPosition: `${f.nX}% ${f.nY}%` }
}

// =========================
// MUSIK: putar hanya bagian tertentu (nStart..nEnd detik), lalu mengulang dari nStart.
// File asli tidak dipotong. Dipakai di undangan dan pratinjau admin.
// =========================
export function applyRange(vAudio, nStart = 0, nEnd = null) {
  const nS = Number(nStart) || 0
  const nE = nEnd ? Number(nEnd) : null
  vAudio.loop = false
  const toStart = () => {
    try { vAudio.currentTime = nS } catch { /* metadata belum siap */ }
  }
  if (vAudio.readyState >= 1) toStart()
  else vAudio.addEventListener('loadedmetadata', toStart, { once: true })
  vAudio.ontimeupdate = () => { if (nE && vAudio.currentTime >= nE) toStart() }
  vAudio.onended = () => { toStart(); vAudio.play().catch(() => {}) }
}

export function fmtSec(n) {
  const s = Math.max(0, Math.round(Number(n) || 0))
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

// "1:05" / "65" -> 65 detik; kosong -> null
export function parseSec(s) {
  const t = String(s ?? '').trim()
  if (!t) return null
  const m = /^(\d{1,2}):([0-5]?\d)$/.exec(t)
  if (m) return Number(m[1]) * 60 + Number(m[2])
  return /^\d{1,4}$/.test(t) ? Number(t) : NaN
}
