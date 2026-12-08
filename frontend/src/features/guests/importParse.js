// =========================
// PEMBACA FILE IMPOR TAMU (Excel template, vCard .vcf, CSV, Contact Picker HP)
// Hasil: baris JSON untuk POST /api/guests/import { contactName, displayName, waNo, category, side, religion, type, companion, maxPax }
// =========================
import readXlsxFile from 'read-excel-file'

// Header template baku -> kunci. Header lain tetap dikenali lewat kata kunci.
const aHEAD_RULES = [
  ['displayName', ['undangan']],
  ['contactName', ['kontak']],
  ['waNo', ['whatsapp', 'telepon', 'nomor', 'hp']],
  ['category', ['kategori']],
  ['side', ['pihak']],
  ['religion', ['agama']],
  ['type', ['tipe', 'vip']],
  ['companion', ['pendamping']],
  ['maxPax', ['maks']],
]

export function rowsFromTable(aRows) {
  if (!aRows.length) return { aList: [], sWarn: 'File kosong' }
  const aHead = aRows[0].map((x) => String(x ?? '').toLowerCase().replace('*', '').trim())
  const vIdx = {}
  for (const [sKey, aWords] of aHEAD_RULES) {
    vIdx[sKey] = aHead.findIndex((h, i) => !Object.values(vIdx).includes(i) && aWords.some((w) => h.includes(w)))
  }
  if (vIdx.contactName < 0) vIdx.contactName = aHead.findIndex((h, i) => h.includes('nama') && !Object.values(vIdx).includes(i))
  if (vIdx.contactName < 0 || vIdx.waNo < 0) {
    return { aList: [], sWarn: 'Header tidak sesuai template. Wajib ada kolom "Nama Kontak" dan "Nomor WhatsApp".' }
  }
  const get = (r, i) => (i >= 0 ? String(r[i] ?? '').trim() : '')
  const aList = aRows
    .slice(1)
    .filter((r) => r.some((c) => String(c ?? '').trim()))
    .map((r) => {
      const vRow = {}
      for (const sKey of Object.keys(vIdx)) vRow[sKey] = get(r, vIdx[sKey])
      vRow.maxPax = Number(vRow.maxPax) || null
      return vRow
    })
  return { aList, sWarn: '' }
}

export async function readExcel(vFile) {
  // Sheet pertama ("Tamu"). Nomor WA disimpan sebagai teks di template, tapi angka juga diterima.
  const aRows = await readXlsxFile(vFile)
  return rowsFromTable(aRows)
}

export function readCsv(sText) {
  const aLines = sText.split(/\r?\n/).filter((l) => l.trim())
  const sDelim = (aLines[0] || '').split(';').length > (aLines[0] || '').split(',').length ? ';' : ','
  return rowsFromTable(aLines.map((l) => l.split(sDelim).map((x) => x.trim().replace(/^"|"$/g, ''))))
}

// =========================
// vCard (.vcf) dari Google Contacts / HP
// - Baris terlipat (diawali spasi) disambung
// - ENCODING=QUOTED-PRINTABLE (vCard 2.1, mis. nama "=41=6E=74=69") didekode ke UTF-8 (emoji ikut terbaca)
// - Nama: FN, cadangan N (Depan Belakang). Nomor: TEL bertipe CELL diutamakan
// =========================
function decodeQp(sValue) {
  const aBytes = []
  for (let i = 0; i < sValue.length; i++) {
    if (sValue[i] === '=' && /^[0-9A-F]{2}$/i.test(sValue.slice(i + 1, i + 3))) {
      aBytes.push(parseInt(sValue.slice(i + 1, i + 3), 16))
      i += 2
    } else {
      aBytes.push(...new TextEncoder().encode(sValue[i]))
    }
  }
  return new TextDecoder('utf-8').decode(new Uint8Array(aBytes))
}

const unescapeV = (s) => s.replace(/\\n/gi, ' ').replace(/\\([,;\\])/g, '$1').trim()

function parseCard(sBlock) {
  // Sambung baris lanjutan QP ("=" di akhir baris) dan baris terlipat (diawali spasi/tab)
  const sText = sBlock.replace(/=\r?\n/g, '').replace(/\r?\n[ \t]/g, '')
  const vCard = { aTel: [] }
  for (const sLine of sText.split(/\r?\n/)) {
    const nColon = sLine.indexOf(':')
    if (nColon < 0) continue
    const aHead = sLine.slice(0, nColon).split(';')
    const sProp = aHead[0].toUpperCase().replace(/^ITEM\d+\./, '')
    const sParams = aHead.slice(1).join(';').toUpperCase()
    let sVal = sLine.slice(nColon + 1)
    if (sParams.includes('QUOTED-PRINTABLE')) sVal = decodeQp(sVal)
    if (sProp === 'FN') vCard.sFn = unescapeV(sVal)
    else if (sProp === 'N') vCard.sN = sVal.split(';').map(unescapeV)
    else if (sProp === 'TEL') vCard.aTel.push({ sNo: sVal.trim(), bCell: /CELL|MOBILE/.test(sParams) })
  }
  const sName = vCard.sFn || [vCard.sN?.[1], vCard.sN?.[0]].filter(Boolean).join(' ')
  const vTel = vCard.aTel.find((t) => t.bCell) || vCard.aTel[0]
  return { contactName: sName, waNo: vTel?.sNo || '' }
}

export function readVcf(sText) {
  const aList = sText
    .split(/BEGIN:VCARD/i)
    .slice(1)
    .map((b) => parseCard(b.split(/END:VCARD/i)[0]))
    .filter((r) => r.waNo)
  return { aList, sWarn: aList.length ? '' : 'Tidak ada kontak bernomor di file .vcf', bPhonebook: true }
}

// Contact Picker API: Chrome Android saja (iPhone & laptop belum mendukung)
export const bCanPickContacts = typeof navigator !== 'undefined' && 'contacts' in navigator && 'ContactsManager' in window

export async function pickContacts() {
  const aPicked = await navigator.contacts.select(['name', 'tel'], { multiple: true })
  return {
    aList: aPicked.filter((c) => c.tel?.length).map((c) => ({ contactName: (c.name?.[0] || '').trim(), waNo: c.tel[0] })),
    sWarn: '',
    bPhonebook: true,
  }
}
