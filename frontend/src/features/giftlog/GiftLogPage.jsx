// =========================
// MYWUDINV011 - KADO & AMPLOP (dicatat setelah acara)
// - Baris otomatis dari Tamu & Kontak + tamu manual (yang datang tanpa ada di daftar undangan)
// - Isi langsung per baris (tersimpan otomatis), cari nama, saring, ringkasan total, ekspor Excel
// =========================
import { useMemo, useState } from 'react'
import { CheckCircle2, Download, Gift, Landmark, PackageOpen, Plus, RotateCcw, Search, Wallet } from 'lucide-react'
import { apiDownload } from '../../shared/api.service.js'
import { PageHead } from '../../shared/AppLayout.jsx'
import { PagerBar, usePaged } from '../../shared/Paged.jsx'
import { useToast } from '../../shared/Toast.jsx'
import { Btn, Card, Field, Input, Modal, Select, Spinner, sInputCls } from '../../shared/ui.jsx'
import { api, useLoad } from '../../shared/useLoad.js'
import GiftRow from './GiftRow.jsx'
import { aGIFT_TYPES, isRecorded, parseDigits, groupDigits, rupiah } from './giftUtil.js'

const aSTATUS = [['ALL', 'Semua'], ['TODO', 'Belum dicatat'], ['DONE', 'Sudah dicatat'], ['MONEY', 'Uang / transfer'], ['GIFT', 'Kado barang'], ['MANUAL', 'Tamu manual']]

function match(r, sStatus) {
  if (sStatus === 'TODO') return !isRecorded(r)
  if (sStatus === 'DONE') return isRecorded(r)
  if (sStatus === 'MONEY') return ['UANG', 'TRANSFER', 'UANG_KADO'].includes(r.Type)
  if (sStatus === 'GIFT') return ['KADO', 'UANG_KADO'].includes(r.Type)
  if (sStatus === 'MANUAL') return r.Manual
  return true
}

function ManualModal({ vRow, aCats, onClose, onSubmit }) {
  const [v, setV] = useState({ name: vRow?.Name || '', catId: vRow?.CatId ?? '', type: vRow?.Type || '', amount: groupDigits(vRow?.Amount), desc: vRow?.Desc || '' })
  const submit = (e) => {
    e.preventDefault()
    onSubmit({ name: v.name.trim(), catId: v.catId === '' ? null : Number(v.catId), type: v.type, amount: parseDigits(v.amount), desc: v.desc.trim() })
  }
  return (
    <Modal sTitle={vRow ? 'Ubah tamu manual' : 'Tambah tamu manual'} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <p className="text-xs text-slate-500">Untuk tamu yang datang tapi tidak ada di daftar undangan. Tidak ikut ke Tamu & Kontak (tidak dikirimi WhatsApp).</p>
        <Field sLabel="Nama tamu"><Input autoFocus required maxLength={80} value={v.name} onChange={(e) => setV({ ...v, name: e.target.value })} placeholder="Mis. Om Dedi & keluarga" /></Field>
        <Field sLabel="Kategori">
          <Select value={v.catId} onChange={(e) => setV({ ...v, catId: e.target.value })}>
            <option value="">— Tanpa kategori —</option>
            {aCats.map((c) => <option key={c.CatId} value={c.CatId}>{c.Name}</option>)}
          </Select>
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field sLabel="Jenis"><Select value={v.type} onChange={(e) => setV({ ...v, type: e.target.value })}>{aGIFT_TYPES.map(([k, s]) => <option key={k} value={k}>{s}</option>)}</Select></Field>
          <Field sLabel="Nominal (Rp)"><Input inputMode="numeric" value={v.amount} disabled={v.type === 'KADO'} onChange={(e) => setV({ ...v, amount: groupDigits(parseDigits(e.target.value)) })} placeholder="0" /></Field>
        </div>
        <Field sLabel="Keterangan kado"><Input maxLength={150} value={v.desc} onChange={(e) => setV({ ...v, desc: e.target.value })} placeholder="Mis. jam tangan" /></Field>
        <div className="flex justify-end gap-2"><Btn v="light" type="button" onClick={onClose}>Batal</Btn><Btn type="submit">{vRow ? 'Simpan' : 'Tambah'}</Btn></div>
      </form>
    </Modal>
  )
}

export default function GiftLogPage() {
  const toast = useToast()
  const { vData: v, setData, bLoading, act } = useLoad('/giftlog')
  const [sQ, setQ] = useState('')
  const [sCat, setCat] = useState('')
  const [sStatus, setStatus] = useState('ALL')
  const [vModal, setModal] = useState(null)   // null | {} (baru) | row (ubah)

  const aRows = useMemo(() => {
    const q = sQ.trim().toLowerCase()
    return (v?.Rows || []).filter((r) => (!q || r.Name.toLowerCase().includes(q)) && (!sCat || String(r.CatId) === sCat) && match(r, sStatus))
  }, [v, sQ, sCat, sStatus])
  const p = usePaged(aRows, 50)
  if (bLoading || !v) return <Spinner />

  const putRow = (vOut) => setData((d) => ({ ...d, Summary: vOut.Summary, Rows: d.Rows.map((r) => (r.Key === vOut.Row.Key ? vOut.Row : r)) }))
  const saveRow = async (r, vBody) => {
    try {
      const vOut = r.Manual ? await api.put(`/giftlog/manual/${r.RecId}`, { ...vBody, name: r.Name, catId: r.CatId }) : await api.put(`/giftlog/guest/${r.GuestId}`, vBody)
      putRow(vOut)
      return true
    } catch (e) {
      toast.error(e.message)
      return false
    }
  }
  const submitManual = async (vBody) => {
    const bEdit = !!vModal?.Key
    const vOut = await act(() => (bEdit ? api.put(`/giftlog/manual/${vModal.RecId}`, vBody) : api.post('/giftlog/manual', vBody)), bEdit ? 'Tamu diubah' : 'Tamu ditambahkan', false)
    if (!vOut) return
    setData((d) => ({ ...d, Summary: vOut.Summary, Rows: bEdit ? d.Rows.map((r) => (r.Key === vOut.Row.Key ? vOut.Row : r)) : [...d.Rows, vOut.Row] }))
    setModal(null)
  }
  // Kosongkan satu baris: tamu undangan -> hapus catatan; tamu manual -> nama tetap, isian kado dikosongkan
  const clearRow = async (r) => {
    if (!window.confirm(`Kosongkan catatan kado "${r.Name}"?`)) return
    const vOut = await act(() => (r.Manual ? api.put(`/giftlog/manual/${r.RecId}`, { name: r.Name, catId: r.CatId, type: '', amount: 0, desc: '' }) : api.del(`/giftlog/guest/${r.GuestId}`)), 'Catatan kado dikosongkan', false)
    if (vOut) putRow(vOut)
  }
  const resetAll = () => {
    if (window.prompt(`SEMUA catatan kado (${v.Summary.Recorded} tamu) akan dikosongkan dan SEMUA tamu manual dihapus.\nDaftar tamu dari Tamu & Kontak tidak terhapus.\n\nKetik RESET untuk lanjut:`) !== 'RESET') return
    act(() => api.post('/giftlog/reset', { confirm: 'RESET' }), 'Semua catatan kado dikosongkan')
  }
  const remove = (r) => window.confirm(`Hapus "${r.Name}" dari daftar kado?`) && act(() => api.del(`/giftlog/manual/${r.RecId}`), 'Tamu manual dihapus')
  const s = v.Summary
  const aStats = [
    [Wallet, 'Total uang', rupiah(s.TotalAmount)],
    [PackageOpen, 'Amplop uang', s.Cash],
    [Landmark, 'Transfer', s.Transfer],
    [Gift, 'Kado barang', s.Gifts],
    [CheckCircle2, 'Tercatat', `${s.Recorded} / ${s.Rows}`],
  ]

  return (
    <>
      <PageHead sTitle="Kado & Amplop" sSub="Dicatat setelah acara. Daftar otomatis dari Tamu & Kontak, ditambah tamu manual. Tersimpan otomatis per baris."
        vRight={<div className="flex flex-wrap gap-2">
          <Btn v="light" bSm disabled={!v.Summary.Recorded && !v.Rows.some((r) => r.Manual)} onClick={resetAll} className="!text-red-600"><RotateCcw size={14} />Reset semua</Btn>
          <Btn v="light" bSm onClick={() => apiDownload('/export/giftlog').catch((e) => toast.error(e.message))}><Download size={14} />Ekspor Excel</Btn>
          <Btn bSm onClick={() => setModal({})}><Plus size={14} />Tambah tamu manual</Btn>
        </div>} />
      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-5">
        {aStats.map(([Icon, sLabel, sVal], i) => (
          <div key={sLabel} className={`rounded-2xl border border-slate-200 bg-white p-4 ${i === 0 ? 'col-span-2 lg:col-span-1' : ''}`}>
            <p className="flex items-center gap-1.5 text-xs text-slate-500"><Icon size={13} />{sLabel}</p>
            <p className="mt-1 truncate text-lg font-semibold tabular-nums text-slate-900">{sVal}</p>
          </div>
        ))}
      </div>
      <Card sTitle="Daftar tamu" sSub="Ketik nama untuk mencari. Tekan Enter di Nominal / Keterangan untuk lanjut ke tamu berikutnya." vIcon={Gift}>
        <div className="mb-4 grid gap-2 sm:grid-cols-[1fr_180px_180px]">
          <div className="relative">
            <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input value={sQ} onChange={(e) => setQ(e.target.value)} placeholder="Cari nama tamu…" className={`${sInputCls} pl-9`} />
          </div>
          <Select value={sCat} onChange={(e) => setCat(e.target.value)}>
            <option value="">Semua kategori</option>
            {v.Categories.map((c) => <option key={c.CatId} value={c.CatId}>{c.Name}</option>)}
          </Select>
          <Select value={sStatus} onChange={(e) => setStatus(e.target.value)}>{aSTATUS.map(([k, sL]) => <option key={k} value={k}>{sL}</option>)}</Select>
        </div>
        {!aRows.length ? <p className="py-10 text-center text-sm text-slate-400">Tidak ada tamu yang cocok.</p> : (
          <>
            <div className="hidden md:block">
              <table className="w-full table-fixed text-left">
                <thead><tr className="text-[11px] uppercase tracking-wide text-slate-400">
                  <th className="pb-2 pl-3 font-medium">Nama</th><th className="w-44 px-1.5 pb-2 font-medium">Jenis</th>
                  <th className="w-40 px-1.5 pb-2 font-medium">Nominal</th><th className="px-1.5 pb-2 font-medium">Keterangan kado</th><th className="w-28" />
                </tr></thead>
                <tbody>{p.aPage.map((r) => <GiftRow key={r.Key} r={r} onSave={saveRow} onEdit={setModal} onDelete={remove} onClear={clearRow} />)}</tbody>
              </table>
            </div>
            <div className="space-y-2.5 md:hidden">{p.aPage.map((r) => <GiftRow key={r.Key} r={r} bCard onSave={saveRow} onEdit={setModal} onDelete={remove} onClear={clearRow} />)}</div>
          </>
        )}
        <PagerBar p={p} />
      </Card>
      {vModal && <ManualModal vRow={vModal.Key ? vModal : null} aCats={v.Categories} onClose={() => setModal(null)} onSubmit={submitManual} />}
    </>
  )
}
