// =========================
// FORMAT & ATURAN TAMPILAN (dipakai admin dan undangan)
// =========================

export const hm = (s) => String(s || '').replace(':', '.')

export function dateText(sDate, bLong = true) {
  if (!sDate) return 'Tanggal segera diumumkan'
  const [y, m, d] = sDate.split('-').map(Number)
  return new Date(y, m - 1, d).toLocaleDateString('id-ID', bLong ? { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' } : { day: 'numeric', month: 'long', year: 'numeric' })
}

// Waktu mulai akad dalam ms (UTC), dari tanggal + jam WIB
export function eventTarget(sDate, sStart) {
  if (!sDate) return null
  const [y, m, d] = sDate.split('-').map(Number)
  const [h, mi] = (sStart || '08:00').split(':').map(Number)
  return Date.UTC(y, m - 1, d, h - 7, mi)
}

export function calUrl(vCfg, sTitle) {
  if (!vCfg.EventDate) return ''
  const sDay = vCfg.EventDate.replaceAll('-', '')
  const t = (s) => String(s || '00:00').replace(':', '') + '00'
  const vQ = new URLSearchParams({
    action: 'TEMPLATE',
    text: sTitle,
    dates: `${sDay}T${t(vCfg.AkadStart)}/${sDay}T${t(vCfg.ResepEnd || vCfg.AkadEnd)}`,
    ctz: 'Asia/Jakarta',
    location: [vCfg.VenueName, vCfg.VenueAddr].filter(Boolean).join(', '),
    details: `Akad ${hm(vCfg.AkadStart)} & Resepsi ${hm(vCfg.ResepStart)} WIB`,
  })
  return 'https://calendar.google.com/calendar/render?' + vQ
}

// Hanya link http(s) yang boleh dipakai sebagai tautan (data lama/typo tidak boleh jadi javascript:)
export const safeHref = (sUrl) => (/^https?:\/\//i.test(sUrl || '') ? sUrl : '')

export const mapsUrl = (vCfg) => safeHref(vCfg.MapsUrl) || 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(`${vCfg.VenueName || ''} ${vCfg.VenueAddr || ''}`)

export function wibHour() {
  return Number(new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Jakarta', hour: 'numeric', hourCycle: 'h23' }).format(new Date()))
}
export function timeGreet() {
  const h = wibHour()
  if (h >= 4 && h < 11) return 'Selamat pagi'
  if (h >= 11 && h < 15) return 'Selamat siang'
  if (h >= 15 && h < 18) return 'Selamat sore'
  return 'Selamat malam'
}

// Domain boleh ditulis dengan http:// (mis. uji lokal http://localhost:5173); tanpa skema dianggap https://
export function inviteLink(sDomain, sToken) {
  const sBase = (sDomain || 'domain-belum-diatur').trim().replace(/\/+$/, '')
  return `${/^https?:\/\//i.test(sBase) ? sBase : 'https://' + sBase}/inv/${sToken}`
}

// Rakit pesan WA dari template. Variabel: {salam_pembuka} {nama_tamu} {nama_mempelai} {tanggal} {link_undangan} {salam_penutup}
export function renderMessage(vCfg, vCouples, vGuest) {
  const bMuslim = vGuest.Religion === 'MUSLIM'
  const sGreet = timeGreet()
  const vVars = {
    salam_pembuka: bMuslim ? "Assalamu'alaikum Warahmatullahi Wabarakatuh.\nBismillahirrahmanirrahim." : sGreet + ',',
    salam_penutup: bMuslim ? "Wassalamu'alaikum Warahmatullahi Wabarakatuh." : '',   // non-Muslim: tanpa salam penutup
    nama_tamu: vGuest.FullName,
    nama_mempelai: `${vCouples?.BRIDE?.NickName || 'Anti'} & ${vCouples?.GROOM?.NickName || 'Asep'}`,
    tanggal: vCfg.EventDate ? dateText(vCfg.EventDate) : '(tanggal menyusul)',
    link_undangan: inviteLink(vCfg.Domain, vGuest.Token),
  }
  const sMsg = Object.entries(vVars).reduce((s, [k, x]) => s.split(`{${k}}`).join(x), vCfg.WaTpl || '')
  // Variabel kosong (mis. salam penutup non-Muslim) tidak boleh meninggalkan baris kosong berlebih
  return sMsg.replace(/\n[ \t]*\n(?:[ \t]*\n)+/g, '\n\n').trim()
}

// =========================
// BUKA WHATSAPP TANPA MENUMPUK TAB
// - 'app' : aplikasi WhatsApp (HP, atau WhatsApp Desktop di laptop) lewat whatsapp:// -> tidak membuka tab baru
// - 'web' : WhatsApp Web. WhatsApp memutus hubungan dengan tab pembuka, jadi tiap tamu membuka tab baru;
//           admin menutupnya (Ctrl+W) setelah mengirim
// =========================
export const bIS_MOBILE = typeof navigator !== 'undefined' && /Android|iPhone|iPad|iPod/i.test(navigator.userAgent)
// 'share': menu Bagikan bawaan HP. Di Samsung (Dual Messenger) menampilkan WhatsApp utama & WhatsApp ganda.
// Nomor tujuan tidak bisa diisi otomatis lewat Bagikan: admin memilih kontak/grup di WhatsApp.
export const bCAN_SHARE = bIS_MOBILE && typeof navigator !== 'undefined' && typeof navigator.share === 'function'

// Grup WhatsApp (tanpa nomor): WhatsApp menampilkan daftar chat, admin memilih grupnya sendiri
export function waUrl(vCfg, vCouples, vGuest, sMode = 'web') {
  const sText = encodeURIComponent(renderMessage(vCfg, vCouples, vGuest))
  if (!vGuest.WaNo) return sMode === 'app' ? `whatsapp://send?text=${sText}` : `https://wa.me/?text=${sText}`
  return sMode === 'app'
    ? `whatsapp://send?phone=${vGuest.WaNo}&text=${sText}`
    : `https://web.whatsapp.com/send?phone=${vGuest.WaNo}&text=${sText}`
}

export function openWhatsApp(vCfg, vCouples, vGuest, sMode) {
  if (sMode === 'share' && bCAN_SHARE) {
    navigator.share({ text: renderMessage(vCfg, vCouples, vGuest) }).catch(() => {})   // dibatalkan admin = abaikan
    return
  }
  const sUrl = waUrl(vCfg, vCouples, vGuest, sMode)
  if (sMode === 'app') window.location.href = sUrl
  else window.open(sUrl, 'mud-whatsapp')
}

export function ago(sIso) {
  if (!sIso) return ''
  const m = Math.round((Date.now() - new Date(sIso).getTime()) / 60000)
  if (m < 1) return 'baru saja'
  if (m < 60) return `${m} menit lalu`
  const h = Math.round(m / 60)
  if (h < 24) return `${h} jam lalu`
  return `${Math.round(h / 24)} hari lalu`
}

export function igUrl(sValue) {
  const t = (sValue || '').trim()
  if (!t) return ''
  return /^https?:\/\//i.test(t) ? t : 'https://instagram.com/' + t.replace(/^@/, '')
}

export const sideNick = (vCouples, sSide) => vCouples?.[sSide]?.NickName || (sSide === 'BRIDE' ? 'Mempelai wanita' : 'Mempelai pria')

export const vWA_TEXT = { PENDING: 'Belum dikirim', OPENED: 'Perlu konfirmasi', SENT: 'Terkirim' }
export const vRSVP_TEXT = { HADIR: 'Hadir', TIDAK_HADIR: 'Tidak hadir' }
export const vCOMP_TEXT = { PARTNER: 'Partner', FAMILY: 'Keluarga', NONE: 'Tanpa' }
