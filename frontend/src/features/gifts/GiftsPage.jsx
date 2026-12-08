// =========================
// MYWUDINV006 - WEDDING GIFT: rekening / e-wallet per mempelai (+ QR) dan alamat kirim kado
// Di undangan tamu memilih tab Anti | Asep.
// =========================
import { useState } from 'react'
import { Gift, Home, Pencil, Plus, Save, Trash2, Upload, X } from 'lucide-react'
import { PageHead } from '../../shared/AppLayout.jsx'
import { sideNick } from '../../shared/format.js'
import { uploadMedia } from '../../shared/media.js'
import { useToast } from '../../shared/Toast.jsx'
import { Btn, Card, Field, Input, Segmented, Spinner, Textarea } from '../../shared/ui.jsx'
import { api, useLoad } from '../../shared/useLoad.js'

function AccountForm({ sSide, vAcc, onSave, onCancel }) {
  const toast = useToast()
  const [v, setV] = useState({ side: sSide, bankName: vAcc?.BankName || '', accNo: vAcc?.AccNo || '', holderName: vAcc?.HolderName || '', qrUrl: vAcc?.QrUrl || '' })
  const [bUp, setUp] = useState(false)
  const set = (k) => (e) => setV({ ...v, [k]: e.target.value })
  const onQr = async (e) => {
    const vFile = e.target.files?.[0]
    e.target.value = ''
    if (!vFile) return
    setUp(true)
    try {
      setV({ ...v, qrUrl: await uploadMedia(vFile, 'photo', 900) })
    } catch (vError) {
      toast.error(vError.message)
    } finally {
      setUp(false)
    }
  }
  return (
    <div className="space-y-2 rounded-2xl border border-blue-200 bg-blue-50/40 p-4">
      <div className="grid gap-2 sm:grid-cols-3">
        <Field sLabel="Bank / e-wallet"><Input value={v.bankName} onChange={set('bankName')} placeholder="BCA / GoPay" maxLength={40} /></Field>
        <Field sLabel="Nomor"><Input value={v.accNo} onChange={set('accNo')} inputMode="numeric" maxLength={40} /></Field>
        <Field sLabel="Atas nama"><Input value={v.holderName} onChange={set('holderName')} maxLength={80} /></Field>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {v.qrUrl && <img src={v.qrUrl} alt="QR" className="h-16 w-16 rounded-lg object-cover ring-1 ring-slate-200" />}
        <label className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 ring-1 ring-slate-200">
          <Upload size={13} />{bUp ? 'Mengunggah…' : v.qrUrl ? 'Ganti QR' : 'Unggah QR (opsional)'}
          <input type="file" accept="image/*" className="hidden" onChange={onQr} disabled={bUp} />
        </label>
        {v.qrUrl && <button onClick={() => setV({ ...v, qrUrl: '' })} className="text-xs text-red-600">Hapus QR</button>}
        <div className="ml-auto flex gap-2">
          <Btn v="soft" bSm onClick={onCancel}><X size={14} />Batal</Btn>
          <Btn v="dark" bSm disabled={bUp} onClick={() => onSave(v)}><Save size={14} />Simpan</Btn>
        </div>
      </div>
    </div>
  )
}

function AddressCard({ sSide, vAddr, onSave }) {
  const [v, setV] = useState({ receiverName: vAddr.ReceiverName, phone: vAddr.Phone, address: vAddr.Address })
  const set = (k) => (e) => setV({ ...v, [k]: e.target.value })
  return (
    <div className="mt-5 rounded-2xl bg-slate-50 p-4">
      <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest text-slate-500"><Home size={14} />Alamat kirim kado</p>
      <div className="grid gap-2 sm:grid-cols-2">
        <Input placeholder="Nama penerima" value={v.receiverName} onChange={set('receiverName')} maxLength={80} />
        <Input placeholder="No. HP penerima (opsional)" value={v.phone} onChange={set('phone')} maxLength={20} />
      </div>
      <Textarea className="mt-2 min-h-[70px]" placeholder="Alamat lengkap (kosong = tidak ditampilkan)" value={v.address} onChange={set('address')} maxLength={400} />
      <Btn v="dark" bSm className="mt-2" onClick={() => onSave(sSide, v)}><Save size={14} />Simpan alamat</Btn>
    </div>
  )
}

export default function GiftsPage() {
  const { vData: v, bLoading, act } = useLoad('/gifts')
  const { vData: vContent } = useLoad('/content')
  const [sSide, setSide] = useState('BRIDE')
  const [vEdit, setEdit] = useState(null) // 'new' | account
  if (bLoading || !v) return <Spinner />

  const vCouples = vContent?.Couples
  const aAcc = v.Accounts.filter((a) => a.Side === sSide)
  const save = async (vBody) => {
    const bNew = vEdit === 'new'
    if (await act(() => (bNew ? api.post('/gifts/accounts', vBody) : api.put(`/gifts/accounts/${vEdit.AccId}`, vBody)), 'Rekening disimpan')) setEdit(null)
  }

  return (
    <>
      <PageHead sTitle="Wedding Gift" sSub="Tamu memilih tab mempelai di undangan, lalu menyalin nomor atau memindai QR." />
      <Card sTitle="Rekening & alamat" vIcon={Gift}>
        <div className="max-w-sm">
          <Segmented aOptions={[['BRIDE', sideNick(vCouples, 'BRIDE')], ['GROOM', sideNick(vCouples, 'GROOM')]]} sValue={sSide} onChange={(s) => { setSide(s); setEdit(null) }} />
        </div>
        <div className="mt-4 space-y-2">
          {aAcc.map((a) =>
            vEdit?.AccId === a.AccId ? (
              <AccountForm key={a.AccId} sSide={sSide} vAcc={a} onSave={save} onCancel={() => setEdit(null)} />
            ) : (
              <div key={a.AccId} className="flex items-center gap-3 rounded-2xl bg-slate-900 p-4 text-white">
                {a.QrUrl && <img src={a.QrUrl} alt="QR" className="h-12 w-12 rounded-lg bg-white object-cover" />}
                <div className="flex-1">
                  <p className="text-[11px] font-semibold uppercase tracking-widest text-sky-300">{a.BankName}</p>
                  <p className="text-lg font-semibold tabular-nums tracking-wider">{a.AccNo}</p>
                  <p className="text-xs text-slate-400">a.n. {a.HolderName}</p>
                </div>
                <button onClick={() => setEdit(a)} className="grid h-9 w-9 place-items-center rounded-lg text-slate-300 hover:bg-white/10" aria-label="Ubah"><Pencil size={15} /></button>
                <button onClick={() => window.confirm('Hapus rekening ini?') && act(() => api.del(`/gifts/accounts/${a.AccId}`), 'Rekening dihapus')} className="grid h-9 w-9 place-items-center rounded-lg text-slate-300 hover:bg-red-500/20 hover:text-red-300" aria-label="Hapus"><Trash2 size={15} /></button>
              </div>
            ),
          )}
          {vEdit === 'new' ? <AccountForm sSide={sSide} onSave={save} onCancel={() => setEdit(null)} /> : <Btn v="light" bSm onClick={() => setEdit('new')}><Plus size={14} />Tambah rekening / e-wallet</Btn>}
        </div>
        <AddressCard key={sSide} sSide={sSide} vAddr={v.Addresses[sSide]} onSave={(s, vBody) => act(() => api.put(`/gifts/addresses/${s}`, vBody), 'Alamat disimpan')} />
      </Card>
    </>
  )
}
