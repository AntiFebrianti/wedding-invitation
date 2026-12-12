// =========================
// JADWAL ALBUM GOOGLE DRIVE: dapat dilihat H+1 s/d H+30 setelah acara (tanggal di HP tamu)
// Tanggal acara kosong -> jadwal belum bisa dihitung -> tombol Drive disembunyikan
// Dipakai undangan (bagian Shared Album) dan halaman /album; ringan, tanpa dependensi.
// =========================
const aMON = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember']

const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n)
export const nDRIVE_DAYS = 30

const fmt = (d, bYear = true) => `${d.getDate()} ${aMON[d.getMonth()]}${bYear ? ` ${d.getFullYear()}` : ''}`

// "29 Mei 2027" untuk cap foto
export function dateLabel(sDate) {
  if (!sDate) return ''
  const [y, m, d] = sDate.split('-').map(Number)
  return fmt(new Date(y, m - 1, d))
}

// { sRange: '30 Mei – 5 Juni 2027', bOpen, bAfter }  | null bila tanggal acara belum diisi
export function driveWindow(sDate) {
  if (!sDate) return null
  const [y, m, d] = sDate.split('-').map(Number)
  const vFrom = addDays(new Date(y, m - 1, d), 1)
  const vTo = addDays(new Date(y, m - 1, d), nDRIVE_DAYS)
  const vNow = new Date()
  const vToday = new Date(vNow.getFullYear(), vNow.getMonth(), vNow.getDate())
  return {
    sRange: `${fmt(vFrom, vFrom.getFullYear() !== vTo.getFullYear())} – ${fmt(vTo)}`,
    bOpen: vToday >= vFrom && vToday <= vTo,
    bAfter: vToday > vTo,
  }
}

export const sDRIVE_NOTE = `Album Google Drive dapat dilihat H+1 s/d H+${nDRIVE_DAYS} setelah acara`
