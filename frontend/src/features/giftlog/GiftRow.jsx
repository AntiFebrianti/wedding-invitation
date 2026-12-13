// =========================
// SATU BARIS DAFTAR KADO: isi langsung (tersimpan otomatis)
// - Jenis: tersimpan saat dipilih; Nominal & Keterangan: tersimpan saat pindah kolom / Enter
// - Enter -> lompat ke kolom yang sama di baris berikutnya (input cepat ratusan amplop)
// - bCard: tampilan kartu untuk HP (tanpa geser kiri-kanan)
// =========================
import { useEffect, useState } from 'react'
import { Check, Eraser, Loader2, Pencil, Trash2, TriangleAlert } from 'lucide-react'
import { Badge, sInputCls } from '../../shared/ui.jsx'
import { aGIFT_TYPES, groupDigits, isRecorded, parseDigits } from './giftUtil.js'

function jumpNext(e) {
  if (e.key !== 'Enter') return
  e.preventDefault()
  const sCol = e.currentTarget.dataset.col
  const aAll = [...document.querySelectorAll(`[data-col="${sCol}"]`)].filter((x) => x.offsetParent)
  const n = aAll.indexOf(e.currentTarget)
  e.currentTarget.blur()
  aAll[n + 1]?.focus()
}

export default function GiftRow({ r, bCard, onSave, onEdit, onDelete, onClear }) {
  const [sType, setType] = useState(r.Type)
  const [sAmount, setAmount] = useState(groupDigits(r.Amount))
  const [sDesc, setDesc] = useState(r.Desc)
  const [sState, setState] = useState('')   // '', saving, ok, err
  useEffect(() => { setType(r.Type); setAmount(groupDigits(r.Amount)); setDesc(r.Desc) }, [r.Type, r.Amount, r.Desc])

  const save = async (vNext) => {
    const vBody = { type: sType, amount: parseDigits(sAmount), desc: sDesc.trim(), ...vNext }
    if (vBody.type === r.Type && vBody.amount === r.Amount && vBody.desc === r.Desc) return
    setState('saving')
    const bOk = await onSave(r, vBody)
    setState(bOk ? 'ok' : 'err')
    if (bOk) setTimeout(() => setState((s) => (s === 'ok' ? '' : s)), 1500)
  }
  const bMoney = sType !== 'KADO'
  const bGift = sType === 'KADO' || sType === 'UANG_KADO'
  const sCls = `${sInputCls} !py-2 text-sm`

  const vName = (
    <div className="min-w-0">
      <p className="truncate text-sm font-medium text-slate-900">{r.Name}</p>
      <div className="mt-0.5 flex flex-wrap items-center gap-1">
        <span className="text-[11px] text-slate-500">{r.Category || 'Tanpa kategori'}</span>
        {r.Manual && <Badge c="blue">Manual</Badge>}
        {r.IsGroup && <Badge c="gray">Grup</Badge>}
        {r.Removed && <Badge c="warn">Dihapus dari tamu</Badge>}
      </div>
    </div>
  )
  const vStatus = (
    <span className="grid h-5 w-5 place-items-center" aria-live="polite">
      {sState === 'saving' && <Loader2 size={14} className="animate-spin text-slate-400" />}
      {sState === 'ok' && <Check size={15} className="text-emerald-500" />}
      {sState === 'err' && <TriangleAlert size={15} className="text-amber-500" title="Gagal menyimpan" />}
    </span>
  )
  const vType = (
    <select value={sType} onChange={(e) => { setType(e.target.value); save({ type: e.target.value }) }} className={`${sCls} bg-slate-50`} aria-label={`Jenis kado ${r.Name}`}>
      {aGIFT_TYPES.map(([k, s]) => <option key={k} value={k}>{s}</option>)}
    </select>
  )
  const vAmount = (
    <div className="relative">
      <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-xs text-slate-400">Rp</span>
      <input data-col="amount" inputMode="numeric" value={sAmount} disabled={!bMoney} placeholder={bMoney ? '0' : '—'}
        onChange={(e) => setAmount(groupDigits(parseDigits(e.target.value)))} onBlur={() => save()} onKeyDown={jumpNext}
        className={`${sCls} pl-9 text-right tabular-nums disabled:bg-slate-50 disabled:text-slate-300`} aria-label={`Nominal ${r.Name}`} />
    </div>
  )
  const vDesc = (
    <input data-col="desc" value={sDesc} maxLength={150} placeholder={bGift ? 'Mis. jam tangan' : 'Catatan (opsional)'}
      onChange={(e) => setDesc(e.target.value)} onBlur={() => save()} onKeyDown={jumpNext} className={sCls} aria-label={`Keterangan ${r.Name}`} />
  )
  const vActions = (
    <span className="flex">
      {isRecorded(r) && <button onClick={() => onClear(r)} className="grid h-8 w-8 place-items-center rounded-lg text-slate-400 hover:bg-amber-50 hover:text-amber-600" title="Kosongkan catatan kado" aria-label="Kosongkan catatan kado"><Eraser size={14} /></button>}
      {r.Manual && <>
      <button onClick={() => onEdit(r)} className="grid h-8 w-8 place-items-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700" title="Ubah nama/kategori" aria-label="Ubah"><Pencil size={14} /></button>
      <button onClick={() => onDelete(r)} className="grid h-8 w-8 place-items-center rounded-lg text-slate-400 hover:bg-red-50 hover:text-red-600" title="Hapus tamu manual" aria-label="Hapus tamu manual"><Trash2 size={14} /></button></>}
    </span>
  )

  if (bCard) {
    return (
      <div className="rounded-2xl border border-slate-200 p-3">
        <div className="flex items-start gap-2"><div className="min-w-0 flex-1">{vName}</div>{vStatus}{vActions}</div>
        <div className="mt-2.5 grid grid-cols-2 gap-2">
          {vType}
          {vAmount}
          <div className="col-span-2">{vDesc}</div>
        </div>
      </div>
    )
  }
  return (
    <tr className="border-t border-slate-100 align-middle">
      <td className="py-2 pl-3 pr-2">{vName}</td>
      <td className="w-44 px-1.5 py-2">{vType}</td>
      <td className="w-40 px-1.5 py-2">{vAmount}</td>
      <td className="px-1.5 py-2">{vDesc}</td>
      <td className="w-28 py-2 pr-2"><div className="flex items-center justify-end gap-0.5">{vStatus}{vActions}</div></td>
    </tr>
  )
}
