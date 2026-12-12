// =========================
// UNGGAH FOTO ALBUM TAMU (langsung dari HP tamu ke Cloudinary)
// - Foto diberi cap kecil nama + tanggal (albumStamp.js), s.d. 3200 px JPEG 85% (cukup cetak 10R, ±1,5–2 MB).
//   Hanya file > 10 MB (batas Cloudinary gratis) yang diperkecil lagi.
// - Tamu bisa membatalkan foto (sebelum/selama/sesudah terkirim): kunci hapus disimpan di HP ini
// - Signature dari backend dipakai ulang ±30 menit (Cloudinary menerima timestamp s.d. 1 jam)
// - Gagal jaringan -> dicoba ulang otomatis 3x (sinyal di gedung sering naik-turun)
// =========================
import { apiFetch, ApiError } from '../../shared/api.service.js'
import { resizeImage } from '../../shared/media.js'
import { preloadStamp, stampPhoto } from './albumStamp.js'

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

// Disiapkan saat halaman dibuka: signature + font cap -> foto pertama langsung terkirim
export function warmUp(sGroup) {
  preloadStamp()
  if (sGroup) getSign(sGroup).catch(() => {})
}

const wait = (nMs) => new Promise((r) => setTimeout(r, nMs))

// Kunci hapus foto milik HP ini (PhotoId -> key)
const sKEYS = 'mud.albumKeys'
function readKeys() { try { return JSON.parse(localStorage.getItem(sKEYS) || '{}') } catch { return {} } }
function writeKeys(v) { try { localStorage.setItem(sKEYS, JSON.stringify(v)) } catch { /* mode privat */ } }
export const hasKey = (iId) => !!readKeys()[iId]
export async function deleteOwn(iId) {
  const v = readKeys()
  await apiFetch(`/album/public/photos/${iId}/delete`, { sMethod: 'POST', vBody: { key: v[iId] || '' } })
  delete v[iId]
  writeKeys(v)
}

const cancelled = () => Object.assign(new Error('Dibatalkan'), { bCancel: true })

// Kirim ke Cloudinary dengan progres (XHR: fetch belum punya progres unggah)
function sendToCloud(vSign, vBlob, sName, onPct, vCtl) {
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
    x.onabort = () => reject(cancelled())
    x.timeout = 120000
    vCtl.fnAbort = () => x.abort()
    x.send(vForm)
  })
}

// Mengembalikan foto yang tercatat di database ({PhotoId, Url, ...})
// vMark: { sNames, sDate } untuk cap foto; vCtl: { bCancel, fnAbort } untuk membatalkan
export async function uploadAlbumPhoto(vFile, { sGroup, sToken, sName, vMark }, onPct = () => {}, vCtl = {}) {
  if (!vFile.type.startsWith('image/') && !/\.(heic|heif)$/i.test(vFile.name)) throw new ApiError('Hanya foto yang bisa diunggah', 400, null)
  let vBlob = (vMark && (await stampPhoto(vFile, vMark).catch(() => null))) || vFile
  if (vCtl.bCancel) throw cancelled()
  if (vBlob.size > nMAX_BYTES) {
    try { vBlob = await resizeImage(vBlob, 3200, 0.85) } catch { throw new ApiError('Foto terlalu besar (> 10 MB) dan tidak bisa diperkecil', 400, null) }
  }
  let vErr
  for (let i = 0; i < 3; i += 1) {
    try {
      if (vCtl.bCancel) throw cancelled()
      const vSign = await getSign(sGroup)
      const sFile = vBlob === vFile ? (vFile.name || 'foto.jpg') : `${(vFile.name || 'foto').replace(/\.[^.]+$/, '')}.jpg`
      const r = await sendToCloud(vSign, vBlob, sFile, onPct, vCtl)
      if (vCtl.bCancel) throw cancelled()
      const p = await apiFetch('/album/public/photos', {
        sMethod: 'POST',
        vBody: { group: sGroup, token: sToken || '', name: sName || '', publicId: r.public_id, version: String(r.version),
          signature: r.signature, format: r.format, width: r.width, height: r.height, bytes: r.bytes },
      })
      if (p.DeleteKey) writeKeys({ ...readKeys(), [p.PhotoId]: p.DeleteKey })
      return p
    } catch (e) {
      if (e.bCancel) throw e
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
// Foto HEIC (jarang, bila gagal diubah di HP) diunduh sebagai JPG agar bisa dibuka di semua perangkat
export const isHeicUrl = (sUrl) => /\.hei[cf]$/i.test(sUrl)
export const asJpg = (sUrl) => (isHeicUrl(sUrl) ? sUrl.replace('/image/upload/', '/image/upload/f_jpg,q_95/') : sUrl)
export const original = (sUrl) => asJpg(sUrl).replace('/image/upload/', '/image/upload/fl_attachment/')
