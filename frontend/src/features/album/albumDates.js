// =========================
// TANGGAL ALBUM: label cap foto + rentang akses Google Drive (status dihitung di server)
// Ringan, tanpa dependensi (ikut dimuat undangan).
// =========================
const aMON = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember']

const parse = (sDate) => { const [y, m, d] = sDate.split('-').map(Number); return new Date(y, m - 1, d) }
const fmt = (d, bYear = true) => `${d.getDate()} ${aMON[d.getMonth()]}${bYear ? ` ${d.getFullYear()}` : ''}`

const aDAY = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu']

// "Sabtu, 29 Mei 2027" (foto berbingkai)
export const dayDateLabel = (sDate) => (sDate ? `${aDAY[parse(sDate).getDay()]}, ${fmt(parse(sDate))}` : '')

// "29 Mei 2027" (cap foto, tanggal mulai akses)
export const dateLabel = (sDate) => (sDate ? fmt(parse(sDate)) : '')

// "30 Mei – 28 Juni 2027"
export function rangeLabel(sFrom, sTo) {
  if (!sFrom || !sTo) return ''
  const a = parse(sFrom)
  const b = parse(sTo)
  return `${fmt(a, a.getFullYear() !== b.getFullYear())} – ${fmt(b)}`
}
