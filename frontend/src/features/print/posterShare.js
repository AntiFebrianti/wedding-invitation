// =========================
// POSTER UNTUK WHATSAPP (tahap 2): satu gambar per tamu, ukuran layar HP (lebar 1080 px)
// Desain sama dengan poster cetak. Dimuat terpisah: hanya saat "Sertakan poster" aktif.
// - Laptop : PNG (clipboard browser hanya menerima PNG) -> Ctrl+V di WhatsApp
// - HP     : JPG (lebih kecil) -> menu Bagikan, teks undangan jadi keterangan gambar
// =========================
import { inviteLink } from '../../shared/format.js'
import { baseUrl, cdn, readFocus } from '../../shared/media.js'
import { loadImage, loadPosterFonts, loadVipStamp } from './posterAssets.js'
import { renderPoster } from './posterRender.js'

const vPhotoCache = new Map()   // foto poster cukup diunduh sekali per halaman

function loadPhoto(sPhoto) {
  if (!vPhotoCache.has(sPhoto)) {
    const p = sPhoto ? loadImage(cdn(baseUrl(sPhoto), 1600)) : Promise.resolve(null)
    vPhotoCache.set(sPhoto, p.catch((e) => { vPhotoCache.delete(sPhoto); throw e }))
  }
  return vPhotoCache.get(sPhoto)
}

/** sType: 'image/png' (laptop) atau 'image/jpeg' (HP). Mengembalikan Blob. */
export async function posterBlob(vContent, vGuest, sLang, bVipStamp, sType) {
  const sPhoto = vContent.Config.PosterPhoto || ''
  const [, vImg, vStamp] = await Promise.all([loadPosterFonts(), loadPhoto(sPhoto), bVipStamp && vGuest.Vip ? loadVipStamp() : null])
  const vCanvas = await renderPoster({
    vCfg: vContent.Config, vCouples: vContent.Couples, vGuest, sLang, vImg, vFocus: readFocus(sPhoto),
    sLink: inviteLink(vContent.Config.Domain, vGuest.Token), nWidth: 1080, vStamp,
  })
  const vBlob = await new Promise((fnOk) => vCanvas.toBlob(fnOk, sType, 0.9))
  vCanvas.width = 0
  if (!vBlob) throw new Error('Poster gagal dibuat')
  return vBlob
}
