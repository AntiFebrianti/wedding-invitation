// =========================
// IMPOR TAMU: Excel (utama, Android & iPhone), vCard (Google Contacts / HP), CSV, Contact Picker (Chrome Android)
// Alur: pilih sumber -> pratinjau (dryRun, cek duplikat di server) -> centang tamu yang diundang -> simpan
// - Nilai default (kategori, pihak, agama, pendamping) mengisi kolom yang kosong, mis. dari .vcf
// - Dari .vcf / kontak HP: semua baris awalnya TIDAK dicentang (isi phonebook bukan semuanya tamu)
// =========================
import { useMemo, useState } from 'react'
import { CheckCircle2, Contact, Download, FileSpreadsheet, RefreshCw, Search, Upload } from 'lucide-react'
import { apiDownload } from '../../shared/api.service.js'
import { sideNick } from '../../shared/format.js'
import { useToast } from '../../shared/Toast.jsx'
import { Badge, Btn, Field, Modal, Select, sInputCls } from '../../shared/ui.jsx'
import { api } from '../../shared/useLoad.js'
import { bCanPickContacts, pickContacts, readCsv, readExcel, readVcf } from './importParse.js'

const vSTATUS = {
  OK: ['ok', 'Siap'],
  DUPLICATE: ['gray', 'Sudah ada'],
  DUP_FILE: ['warn', 'Ganda di file'],
  INVALID: ['bad', 'Perlu diperbaiki'],
}

function Defaults({ v, setV, aCategories, vCouples }) {
  const set = (k) => (e) => setV({ ...v, [k]: e.target.value })
  return (
    <div className="grid gap-2 rounded-2xl bg-slate-50 p-3 sm:grid-cols-4">
      <Field sLabel="Kategori (jika kosong)">
        <Select value={v.category} onChange={set('category')}>{aCategories.map((c) => <option key={c.CategoryId} value={c.Name}>{c.Name}</option>)}</Select>
      </Field>
      <Field sLabel="Pihak (jika kosong)">
        <Select value={v.side} onChange={set('side')}>
          <option value="GROOM">{sideNick(vCouples, 'GROOM')}</option>
          <option value="BRIDE">{sideNick(vCouples, 'BRIDE')}</option>
        </Select>
      </Field>
      <Field sLabel="Agama (jika kosong)">
        <Select value={v.religion} onChange={set('religion')}><option value="Muslim">Muslim</option><option value="Non-Muslim">Non-Muslim</option></Select>
      </Field>
      <Field sLabel="Pendamping (jika kosong)">
        <Select value={v.companion} onChange={set('companion')}><option value="Partner">& Partner</option><option value="Keluarga">& Keluarga</option><option value="Tanpa">Tanpa</option></Select>
      </Field>
    </div>
  )
}

export default function ImportModal({ aCategories, vCouples, onClose, onDone }) {
  const toast = useToast()
  const [vDef, setDef] = useState({ category: aCategories[0]?.Name || '', side: 'GROOM', religion: 'Muslim', companion: 'Partner' })
  const [vSource, setSource] = useState(null) // { aList, bPhonebook }
  const [vPreview, setPreview] = useState(null)
  const [aPick, setPick] = useState([]) // nomor baris (Row) yang dicentang
  const [sQuery, setQuery] = useState('')
  const [bBusy, setBusy] = useState(false)
  const [sWarn, setWarn] = useState('')

  // Kolom kosong diisi nilai default
  const withDefaults = (aList) => aList.map((r) => ({ ...r, category: r.category || vDef.category, side: r.side || vDef.side, religion: r.religion || vDef.religion, companion: r.companion || vDef.companion }))

  const check = async (vParsed) => {
    setWarn(vParsed.sWarn)
    if (!vParsed.aList.length) return
    setBusy(true)
    try {
      const vOut = await api.post('/guests/import', { dryRun: true, rows: withDefaults(vParsed.aList) })
      setSource(vParsed)
      setPreview(vOut)
      // Excel/CSV: semua baris siap dicentang. Phonebook: tidak ada yang dicentang dulu.
      setPick(vParsed.bPhonebook ? [] : vOut.Rows.filter((r) => r.Status === 'OK').map((r) => r.Row))
    } catch (e) {
      toast.error(e.message)
    } finally {
      setBusy(false)
    }
  }

  const onFile = async (e) => {
    const vFile = e.target.files?.[0]
    e.target.value = ''
    if (!vFile) return
    try {
      const sName = vFile.name.toLowerCase()
      if (sName.endsWith('.xlsx')) await check(await readExcel(vFile))
      else if (sName.endsWith('.vcf')) await check(readVcf(await vFile.text()))
      else if (sName.endsWith('.csv')) await check(readCsv(await vFile.text()))
      else setWarn('Format tidak didukung. Gunakan .xlsx, .vcf, atau .csv')
    } catch (vError) {
      setWarn(`File tidak bisa dibaca: ${vError.message}`)
    }
  }

  const onPick = async () => {
    try {
      await check(await pickContacts())
    } catch {
      setWarn('Pemilihan kontak dibatalkan atau tidak diizinkan')
    }
  }

  const save = async () => {
    setBusy(true)
    try {
      const aRows = withDefaults(vSource.aList).filter((_, i) => aPick.includes(i + 1))
      const vOut = await api.post('/guests/import', { dryRun: false, rows: aRows })
      toast.success(`${vOut.Saved} tamu diimpor`)
      onDone()
    } catch (e) {
      toast.error(e.message)
    } finally {
      setBusy(false)
    }
  }

  const aShown = useMemo(() => {
    const q = sQuery.trim().toLowerCase()
    return (vPreview?.Rows || []).filter((r) => !q || `${r.ContactName} ${r.WaNo}`.toLowerCase().includes(q))
  }, [vPreview, sQuery])
  const aShownOk = aShown.filter((r) => r.Status === 'OK').map((r) => r.Row)
  const bAllShown = aShownOk.length > 0 && aShownOk.every((n) => aPick.includes(n))
  const toggle = (n) => setPick(aPick.includes(n) ? aPick.filter((x) => x !== n) : [...aPick, n])
  const toggleShown = () => setPick(bAllShown ? aPick.filter((n) => !aShownOk.includes(n)) : [...new Set([...aPick, ...aShownOk])])

  return (
    <Modal sTitle="Impor tamu" onClose={onClose} bWide>
      {!vPreview ? (
        <div className="space-y-4">
          <div className="rounded-2xl border border-blue-200 bg-blue-50 p-4 text-sm text-blue-900">
            <p className="font-semibold">Cara paling aman: template Excel</p>
            <ol className="mt-1 list-decimal space-y-0.5 pl-5 text-xs">
              <li>Unduh template (header & pilihan dropdown sudah benar).</li>
              <li>Isi di Excel / Google Sheets / WPS (HP atau laptop), simpan sebagai .xlsx.</li>
              <li>Unggah di sini. Nomor yang sudah ada otomatis dilewati.</li>
            </ol>
            <Btn v="light" bSm className="mt-3" onClick={() => apiDownload('/export/template').catch((e) => toast.error(e.message))}>
              <Download size={14} />
              Unduh template Excel
            </Btn>
          </div>
          <Defaults v={vDef} setV={setDef} aCategories={aCategories} vCouples={vCouples} />
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="flex cursor-pointer flex-col items-center gap-2 rounded-2xl border-2 border-dashed border-slate-300 p-6 text-center hover:border-blue-500">
              <FileSpreadsheet className="text-blue-600" />
              <span className="text-sm font-medium text-slate-900">Pilih file .xlsx / .vcf / .csv</span>
              <span className="text-[11px] text-slate-500">.vcf = ekspor Google Contacts / kontak HP (nama & nomor saja)</span>
              <input type="file" accept=".xlsx,.vcf,.csv" className="hidden" onChange={onFile} disabled={bBusy} />
            </label>
            <button type="button" onClick={onPick} disabled={!bCanPickContacts || bBusy} className="flex flex-col items-center gap-2 rounded-2xl border-2 border-dashed border-slate-300 p-6 text-center hover:border-blue-500 disabled:cursor-not-allowed disabled:opacity-50">
              <Contact className="text-blue-600" />
              <span className="text-sm font-medium text-slate-900">Pilih dari kontak HP</span>
              <span className="text-[11px] text-slate-500">{bCanPickContacts ? 'Chrome Android' : 'Tidak didukung di perangkat/browser ini (iPhone & laptop)'}</span>
            </button>
          </div>
          {sWarn && <p className="rounded-xl bg-amber-50 p-3 text-xs text-amber-800">{sWarn}</p>}
          {bBusy && <p className="text-sm text-slate-500">Memeriksa…</p>}
        </div>
      ) : (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            {Object.entries(vPreview.Count).map(([k, n]) => <Badge key={k} c={vSTATUS[k][0]}>{vSTATUS[k][1]}: {n}</Badge>)}
            <Badge c="blue">Dicentang: {aPick.length}</Badge>
          </div>
          {vSource.bPhonebook && <p className="rounded-xl bg-amber-50 p-3 text-xs text-amber-800">File kontak berisi seluruh isi phonebook. Centang hanya yang benar-benar diundang.</p>}
          <details className="rounded-2xl border border-slate-200 p-3">
            <summary className="cursor-pointer text-xs font-medium text-slate-600">Ubah nilai default (kategori, pihak, agama, pendamping)</summary>
            <div className="mt-3"><Defaults v={vDef} setV={setDef} aCategories={aCategories} vCouples={vCouples} /></div>
            <Btn v="light" bSm className="mt-2" disabled={bBusy} onClick={() => check(vSource)}><RefreshCw size={14} />Periksa ulang</Btn>
          </details>
          <div className="relative">
            <Search size={16} className="absolute left-3 top-3.5 text-slate-400" />
            <input className={sInputCls + ' pl-9'} placeholder="Cari nama / nomor" value={sQuery} onChange={(e) => setQuery(e.target.value)} />
          </div>
          <div className="max-h-[45vh] overflow-auto rounded-2xl border border-slate-200">
            <table className="w-full text-left text-xs">
              <thead className="sticky top-0 bg-slate-50 text-slate-500">
                <tr>
                  <th className="w-10 p-2.5"><input type="checkbox" className="h-4 w-4 accent-blue-600" checked={bAllShown} onChange={toggleShown} aria-label="Centang semua yang tampil" /></th>
                  <th className="p-2.5">Nama</th><th className="p-2.5">Nomor</th><th className="p-2.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {aShown.map((r) => (
                  <tr key={r.Row} className={aPick.includes(r.Row) ? 'bg-blue-50/50' : ''}>
                    <td className="p-2.5">{r.Status === 'OK' && <input type="checkbox" className="h-4 w-4 accent-blue-600" checked={aPick.includes(r.Row)} onChange={() => toggle(r.Row)} aria-label={`Pilih ${r.ContactName}`} />}</td>
                    <td className="p-2.5 font-medium text-slate-900">{r.ContactName || '(tanpa nama)'}</td>
                    <td className="p-2.5 tabular-nums">{r.WaNo}</td>
                    <td className="p-2.5"><Badge c={vSTATUS[r.Status][0]}>{vSTATUS[r.Status][1]}</Badge>{r.Status !== 'OK' && <span className="ml-1.5 text-slate-500">{r.Message}</span>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex flex-wrap justify-end gap-2">
            <Btn v="light" onClick={() => { setPreview(null); setSource(null); setPick([]) }}><Upload size={16} />Pilih file lain</Btn>
            <Btn v="dark" onClick={save} disabled={!aPick.length || bBusy}><CheckCircle2 size={16} />Simpan {aPick.length} tamu</Btn>
          </div>
        </div>
      )}
    </Modal>
  )
}
