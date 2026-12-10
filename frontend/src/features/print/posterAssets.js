// =========================
// ASET POSTER (font + teks EN/ID + data acara)
// Font dimuat sekali lewat FontFace sebelum menggambar (canvas tidak menunggu font CSS).
// Semua file di folder print/ hanya dimuat saat menu Undangan Cetak dibuka (tidak ikut ke tamu).
// =========================
import ryeUrl from '@fontsource/rye/files/rye-latin-400-normal.woff2?url'
import ost400Url from '@fontsource/old-standard-tt/files/old-standard-tt-latin-400-normal.woff2?url'
import ost700Url from '@fontsource/old-standard-tt/files/old-standard-tt-latin-700-normal.woff2?url'
import csc600Url from '@fontsource/cormorant-sc/files/cormorant-sc-latin-600-normal.woff2?url'
import csc700Url from '@fontsource/cormorant-sc/files/cormorant-sc-latin-700-normal.woff2?url'
import ost400ItUrl from '@fontsource/old-standard-tt/files/old-standard-tt-latin-400-italic.woff2?url'
import vipStampUrl from '../../assets/print/vip-stamp.webp'

let pFonts = null

export function loadPosterFonts() {
  if (pFonts) return pFonts
  const aDefs = [
    ['PosterRye', ryeUrl, {}], ['PosterSerif', ost400Url, { weight: '400' }], ['PosterSerif', ost700Url, { weight: '700' }],
    ['PosterSerif', ost400ItUrl, { weight: '400', style: 'italic' }],
    ['PosterSC', csc600Url, { weight: '600' }], ['PosterSC', csc700Url, { weight: '700' }],
  ]
  pFonts = Promise.all(aDefs.map(([sName, sUrl, vDesc]) => new FontFace(sName, `url(${sUrl})`, vDesc).load().then((f) => document.fonts.add(f))))
    .catch((e) => { pFonts = null; throw e })
  return pFonts
}

// Teks tetap per bahasa poster (EN = rekan / WANTED, ID = tamu sepuh / UNDANGAN)
export const vPOSTER_TEXT = {
  EN: { sTop: 'YOU ARE', sBig: 'WANTED', sSub: 'TO JOIN US FOR THE WEDDING OF', sTag: 'OUR WEDDING', sTo: 'TO:', sScan: 'SCAN ME', sScanSub: 'Invitation & RSVP', sNote: 'Scan the code for directions & to RSVP' },
  ID: { sTop: 'DENGAN HORMAT', sBig: 'UNDANGAN', sSub: 'MENGHARAP KEHADIRAN DI PERNIKAHAN KAMI', sTag: 'MOHON DOA RESTU', sTo: 'Kepada Yth.', sScan: 'SCAN ME', sScanSub: 'Undangan & RSVP', sNote: 'Pindai kode untuk lokasi & konfirmasi kehadiran' },
}

const aDAY_EN = ['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY']
const aMON_EN = ['JAN', 'FEB', 'MARCH', 'APRIL', 'MAY', 'JUNE', 'JULY', 'AUG', 'SEPT', 'OCT', 'NOV', 'DEC']
const aDAY_ID = ['MINGGU', 'SENIN', 'SELASA', 'RABU', 'KAMIS', 'JUMAT', 'SABTU']
const aMON_ID = ['JANUARI', 'FEBRUARI', 'MARET', 'APRIL', 'MEI', 'JUNI', 'JULI', 'AGUSTUS', 'SEPTEMBER', 'OKTOBER', 'NOVEMBER', 'DESEMBER']

// Jam di poster = mulai resepsi (acara untuk tamu); bila kosong pakai mulai akad
export function posterDateLine(vCfg, sLang) {
  if (!vCfg.EventDate) return sLang === 'ID' ? 'TANGGAL SEGERA DIUMUMKAN' : 'DATE TO BE ANNOUNCED'
  const [y, m, d] = vCfg.EventDate.split('-').map(Number)
  const nDow = new Date(y, m - 1, d).getDay()
  const sStart = vCfg.ResepStart || vCfg.AkadStart || ''
  const [h, mi] = sStart.split(':').map(Number)
  if (sLang === 'ID') {
    const sTime = sStart ? `${String(h).padStart(2, '0')}.${String(mi).padStart(2, '0')} WIB` : ''
    return [aDAY_ID[nDow], `${d} ${aMON_ID[m - 1]} ${y}`, sTime].filter(Boolean).join('  |  ')
  }
  const sTime = sStart ? `${((h + 11) % 12) + 1}:${String(mi).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}` : ''
  return [aDAY_EN[nDow], `${aMON_EN[m - 1]} ${d}, ${y}`, sTime].filter(Boolean).join('  |  ')
}

// Nama mempelai di poster: urutan wanita & pria (sama dengan undangan online)
export function coupleLine(vCouples) {
  return [vCouples?.BRIDE?.NickName, vCouples?.GROOM?.NickName].filter(Boolean).map((s) => s.toUpperCase())
}

export function loadImage(sSrc) {
  return new Promise((fnOk, fnErr) => {
    const vImg = new Image()
    vImg.crossOrigin = 'anonymous'   // Cloudinary mengizinkan CORS -> canvas boleh diekspor
    vImg.onload = () => fnOk(vImg)
    vImg.onerror = () => fnErr(new Error('Foto poster gagal dimuat'))
    vImg.src = sSrc
  })
}

// Stempel VIP (latar sudah transparan, posisi lurus; kemiringan diatur saat digambar)
let pStamp = null
export function loadVipStamp() {
  if (!pStamp) pStamp = loadImage(vipStampUrl).catch((e) => { pStamp = null; throw e })
  return pStamp
}

// Sakelar "Stempel VIP" (menu Undangan Cetak) dipakai juga oleh poster WhatsApp
export const sVIP_STAMP_KEY = 'mud.posterVipStamp'
export function readVipStamp() {
  try { return localStorage.getItem(sVIP_STAMP_KEY) !== 'N' } catch { return true }
}
