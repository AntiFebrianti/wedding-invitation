// =========================
// DAFTAR KADO: pilihan jenis + format rupiah
// =========================
export const aGIFT_TYPES = [
  ['', '— Belum —'],
  ['UANG', 'Uang (amplop)'],
  ['TRANSFER', 'Transfer'],
  ['KADO', 'Kado (barang)'],
  ['UANG_KADO', 'Uang + Kado'],
]
export const vGIFT_TEXT = Object.fromEntries(aGIFT_TYPES)
const vFmt = new Intl.NumberFormat('id-ID')
export const rupiah = (n) => `Rp ${vFmt.format(n || 0)}`
export const groupDigits = (n) => (n ? vFmt.format(n) : '')
export const parseDigits = (s) => Number(String(s || '').replace(/\D/g, '').slice(0, 11)) || 0
export const isRecorded = (r) => !!(r.Type || r.Amount || r.Desc)
