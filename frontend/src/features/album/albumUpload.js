// =========================
// UNGGAH FOTO ALBUM TAMU (langsung dari HP tamu ke Cloudinary)
// - File ASLI dikirim (kualitas cetak). Hanya foto > 10 MB (batas Cloudinary gratis) diperkecil ke 4000 px.
// - Signature dari backend dipakai ulang ±30 menit (Cloudinary menerima timestamp s.d. 1 jam)
// - Gagal jaringan -> dicoba ulang otomatis 3x (sinyal di gedung sering naik-turun)
// =========================
import { apiFetch, ApiError } from '../../shared/api.service.js'
import { resizeImage } from '../../shared/media.js'

const nMAX_BYTES = 10 * 1024 * 1024
const nSIGN_TTL = 30 * 60 * 1000
const vSignCache = {}

async function getSign(sGroup) {
  const v = vSignCache[sGroup]
  if (v && Date.now() - v.nAt < nSIGN_TTL) return v.vSign
  const vSign = await apiFetch('/album/public/sign', { sMethod: 'POST', vBody: { group: sGroup } })
  vSignCache[sGroup] = { vSign, nAt: Date.now() }
  return vSign
}

const wait = (nMs) => new Promise((r) => setTimeout(r, nMs))

// Kirim ke Cloudinary dengan progres (XHR: fetch belum punya progres unggah)
function sendToCloud(vSign, vBlob, sName, onPct) {
  return new Promise((resolve, reject) => {
    const vForm = new FormData()
    vForm.append('file', vBlob, sName)
    vForm.append('api_key', vSign.ApiKey)
    vForm.append('timestamp', vSign.Timestamp)
    vForm.append('folder', vSign.Folder)
    vForm.append('allowed_formats', vSign.AllowedFormats)
    vForm.append('signature', vSign.Signature)
    const x = new XMLHttpRequest()
    x.open('POST', `https://api.cloudinary.com/v1_1/${vSign.CloudName}/image/upload`)
    x.upload.onprogress = (e) => e.lengthComputable && onPct(Math.round((e.loaded / e.total) * 100))
    x.onload = () => {
      let vJson = {}
      try { vJson = JSON.parse(x.responseText) } catch { /* bukan JSON */ }
      if (x.status >= 200 && x.status < 300 && vJson.public_id) resolve(vJson)
      else reject(new ApiError(vJson?.error?.message?.includes('format') ? 'Format file tidak didukung (hanya foto)' : (vJson?.error?.message || 'Unggahan ditolak'), x.status, null))
    }
    x.onerror = () => reject(new ApiError('Koneksi terputus', 0, null))
    x.ontimeout = () => reject(new ApiError('Koneksi terlalu lambat', 0, null))
    x.timeout = 120000
    x.send(vForm)
  })
}

// Mengembalikan foto yang tercatat di database ({PhotoId, Url, ...})
export async function uploadAlbumPhoto(vFile, { sGroup, sToken, sName }, onPct = () => {}) {
  if (!vFile.type.startsWith('image/') && !/\.(heic|heif)$/i.test(vFile.name)) throw new ApiError('Hanya foto yang bisa diunggah', 400, null)
  let vBlob = vFile
  if (vFile.size > nMAX_BYTES) {
    try { vBlob = await resizeImage(vFile, 4000, 0.92) } catch { throw new ApiError('Foto terlalu besar (> 10 MB) dan tidak bisa diperkecil', 400, null) }
  }
  let vErr
  for (let i = 0; i < 3; i += 1) {
    try {
      const vSign = await getSign(sGroup)
      const r = await sendToCloud(vSign, vBlob, vFile.name || 'foto.jpg', onPct)
      return await apiFetch('/album/public/photos', {
        sMethod: 'POST',
        vBody: { group: sGroup, token: sToken || '', name: sName || '', publicId: r.public_id, version: String(r.version),
          signature: r.signature, format: r.format, width: r.width, height: r.height, bytes: r.bytes },
      })
    } catch (e) {
      vErr = e
      if (e.nHttp === 401 || e.nHttp === 403) delete vSignCache[sGroup]   // signature kedaluwarsa / album ditutup
      if (e.nHttp >= 400 && e.nHttp < 500 && e.nHttp !== 401) break         // ditolak: percuma diulang
      await wait(1500 * (i + 1))
    }
  }
  throw vErr
}

// Thumbnail & unduhan file asli dari URL Cloudinary
export const thumb = (sUrl, nW = 400) => sUrl.replace('/image/upload/', `/image/upload/c_limit,w_${nW},q_auto,f_auto/`)
export const original = (sUrl) => sUrl.replace('/image/upload/', '/image/upload/fl_attachment/')
