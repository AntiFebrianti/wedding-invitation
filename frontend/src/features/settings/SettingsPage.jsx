// =========================
// MYWUDINV008 - SISTEM: kategori tamu, nomor WA pengirim, mode arsip, ekspor & cadangan, password admin
// =========================
import { useState } from 'react'
import { Archive, Database, Download, KeyRound, Pencil, Phone, Plus, Save, Tags, Trash2 } from 'lucide-react'
import { PageHead } from '../../shared/AppLayout.jsx'
import { apiDownload } from '../../shared/api.service.js'
import { ago } from '../../shared/format.js'
import { useToast } from '../../shared/Toast.jsx'
import { Btn, Card, Field, Input, Select, Spinner } from '../../shared/ui.jsx'
import { api, useLoad } from '../../shared/useLoad.js'
import MonitorCard from './MonitorCard.jsx'

function Categories({ aCats, act }) {
  const [sNew, setNew] = useState('')
  const [vEdit, setEdit] = useState(null)
  const add = async () => {
    if (await act(() => api.post('/settings/categories', { name: sNew }).then((a) => ({ Categories: a })), 'Kategori ditambahkan')) setNew('')
  }
  return (
    <Card sTitle="Kategori tamu" sSub="Dipakai untuk antrean kirim WA & rekap" vIcon={Tags}>
      <div className="divide-y divide-slate-100">
        {aCats.map((c) => (
          <div key={c.CategoryId} className="flex items-center gap-2 py-2">
            {vEdit?.CategoryId === c.CategoryId ? (
              <>
                <Input value={vEdit.Name} onChange={(e) => setEdit({ ...vEdit, Name: e.target.value })} maxLength={40} />
                <Btn v="dark" bSm onClick={async () => (await act(() => api.put(`/settings/categories/${c.CategoryId}`, { name: vEdit.Name }).then((a) => ({ Categories: a })), 'Kategori disimpan')) && setEdit(null)}><Save size={14} /></Btn>
              </>
            ) : (
              <>
                <p className="flex-1 text-sm text-slate-900">{c.Name} <span className="text-xs text-slate-400">· {c.GuestCount} tamu</span></p>
                <button onClick={() => setEdit(c)} className="grid h-8 w-8 place-items-center rounded-lg text-slate-400 hover:bg-slate-100" aria-label="Ubah"><Pencil size={14} /></button>
                <button onClick={() => act(() => api.del(`/settings/categories/${c.CategoryId}`).then((a) => ({ Categories: a })), 'Kategori dihapus')} className="grid h-8 w-8 place-items-center rounded-lg text-slate-400 hover:bg-red-50 hover:text-red-600" aria-label="Hapus"><Trash2 size={14} /></button>
              </>
            )}
          </div>
        ))}
      </div>
      <div className="mt-3 flex gap-2">
        <Input placeholder="Kategori baru, mis. Tetangga" value={sNew} onChange={(e) => setNew(e.target.value)} maxLength={40} />
        <Btn v="light" disabled={!sNew.trim()} onClick={add}><Plus size={16} />Tambah</Btn>
      </div>
    </Card>
  )
}

function Senders({ aSenders, act }) {
  const vEmpty = { label: '', side: 'GROOM', waNo: '' }
  const [v, setV] = useState(vEmpty)
  const [iEdit, setEdit] = useState(null)
  const set = (k) => (e) => setV({ ...v, [k]: e.target.value })
  const save = async () => {
    const fn = () => (iEdit ? api.put(`/settings/senders/${iEdit}`, v) : api.post('/settings/senders', v)).then((a) => ({ Senders: a }))
    if (await act(fn, 'Pengirim disimpan')) {
      setV(vEmpty)
      setEdit(null)
    }
  }
  return (
    <Card sTitle="Nomor WhatsApp pengirim" sSub="Asep dan Anti bisa punya lebih dari satu nomor" vIcon={Phone}>
      <div className="divide-y divide-slate-100">
        {aSenders.map((s) => (
          <div key={s.SenderId} className="flex items-center gap-2 py-2">
            <p className="flex-1 text-sm text-slate-900">{s.Label} <span className="text-xs text-slate-400">· +{s.WaNo} · {s.Side === 'BRIDE' ? 'Wanita' : 'Pria'}</span></p>
            <button onClick={() => { setEdit(s.SenderId); setV({ label: s.Label, side: s.Side, waNo: s.WaNo }) }} className="grid h-8 w-8 place-items-center rounded-lg text-slate-400 hover:bg-slate-100" aria-label="Ubah"><Pencil size={14} /></button>
            <button onClick={() => act(() => api.del(`/settings/senders/${s.SenderId}`).then((a) => ({ Senders: a })), 'Pengirim dihapus')} className="grid h-8 w-8 place-items-center rounded-lg text-slate-400 hover:bg-red-50 hover:text-red-600" aria-label="Hapus"><Trash2 size={14} /></button>
          </div>
        ))}
        {!aSenders.length && <p className="py-2 text-xs text-slate-400">Belum ada nomor.</p>}
      </div>
      <div className="mt-3 grid gap-2 sm:grid-cols-[1fr_1fr_auto_auto]">
        <Input placeholder="Label, mis. WA Asep (Pribadi)" value={v.label} onChange={set('label')} maxLength={40} />
        <Input placeholder="08…" value={v.waNo} onChange={set('waNo')} inputMode="tel" />
        <Select value={v.side} onChange={set('side')}><option value="GROOM">Pria</option><option value="BRIDE">Wanita</option></Select>
        <Btn v="light" onClick={save} disabled={!v.label || !v.waNo}>{iEdit ? <Save size={16} /> : <Plus size={16} />}{iEdit ? 'Simpan' : 'Tambah'}</Btn>
      </div>
      <p className="mt-3 rounded-xl bg-slate-50 p-3 text-xs text-slate-500">Website tidak bisa memilih akun WhatsApp. Pesan terkirim dari akun WA yang aktif di HP; pilihan ini hanya mencatat pesan dikirim dari nomor mana.</p>
    </Card>
  )
}

function Password() {
  const toast = useToast()
  const [v, setV] = useState({ oldPassword: '', newPassword: '', sRepeat: '' })
  const set = (k) => (e) => setV({ ...v, [k]: e.target.value })
  const save = async () => {
    if (v.newPassword !== v.sRepeat) return toast.error('Ulangi password baru tidak sama')
    try {
      await api.post('/settings/password', { oldPassword: v.oldPassword, newPassword: v.newPassword })
      toast.success('Password diganti')
      setV({ oldPassword: '', newPassword: '', sRepeat: '' })
    } catch (e) {
      toast.error(e.message)
    }
  }
  return (
    <Card sTitle="Ganti password saya" sSub="Min. 8 karakter, huruf + angka + 1 simbol (. @ # ! $ % ? - _ + = ~ ^)" vIcon={KeyRound}>
      <div className="grid gap-2 sm:grid-cols-3">
        <Field sLabel="Password lama"><Input type="password" value={v.oldPassword} onChange={set('oldPassword')} autoComplete="current-password" /></Field>
        <Field sLabel="Password baru"><Input type="password" value={v.newPassword} onChange={set('newPassword')} autoComplete="new-password" /></Field>
        <Field sLabel="Ulangi password baru"><Input type="password" value={v.sRepeat} onChange={set('sRepeat')} autoComplete="new-password" /></Field>
      </div>
      <Btn v="dark" bSm className="mt-3" onClick={save} disabled={!v.oldPassword || !v.newPassword}><Save size={14} />Ganti password</Btn>
    </Card>
  )
}

export default function SettingsPage() {
  const toast = useToast()
  const { vData: v, setData, bLoading, act } = useLoad('/settings')
  const { vData: vContent, setData: setContent, act: actContent } = useLoad('/content')
  if (bLoading || !v) return <Spinner />
  // Aksi kategori/pengirim mengembalikan sebagian data -> digabung ke data halaman
  const actMerge = async (fnCall, sOk) => {
    const vPart = await act(fnCall, sOk, false)
    if (vPart) setData((vOld) => ({ ...vOld, ...vPart }))
    return vPart
  }
  const download = (sWhat) => apiDownload(`/export/${sWhat}`).catch((e) => toast.error(e.message))
  const bArchived = vContent?.Config?.Archived
  const toggleArchive = async () => {
    const vCfg = await actContent(() => api.put('/content/config', { archived: !bArchived }), !bArchived ? 'Mode arsip aktif' : 'Mode arsip dimatikan', false)
    if (vCfg) setContent({ ...vContent, Config: vCfg })
  }

  return (
    <>
      <PageHead sTitle="Sistem" />
      <div className="grid gap-6 lg:grid-cols-2">
        <MonitorCard />
        <Categories aCats={v.Categories} act={actMerge} />
        <Senders aSenders={v.Senders} act={actMerge} />
        <Card sTitle="Ekspor & cadangan" sSub="Simpan cadangan di tempat aman: berisi nomor WA tamu" vIcon={Database}>
          <div className="flex flex-wrap gap-2">
            <Btn v="light" bSm onClick={() => download('guests')}><Download size={14} />Rekap tamu (.xlsx)</Btn>
            <Btn v="light" bSm onClick={() => download('template')}><Download size={14} />Template impor (.xlsx)</Btn>
            <Btn v="light" bSm onClick={() => download('backup')}><Download size={14} />Cadangan (.json)</Btn>
          </div>
        </Card>
        <Card sTitle="Mode arsip" sSub="Setelah acara: undangan tetap bisa dibuka, RSVP ditutup, muncul ucapan terima kasih." vIcon={Archive}>
          <label className={`flex cursor-pointer items-center gap-3 rounded-2xl border p-4 ${bArchived ? 'border-blue-500 bg-blue-50/60' : 'border-slate-200'}`}>
            <input type="checkbox" className="h-4 w-4 accent-blue-600" checked={Boolean(bArchived)} onChange={toggleArchive} disabled={!vContent} />
            <span className="text-sm text-slate-900">{bArchived ? 'Aktif' : 'Tidak aktif'}</span>
          </label>
        </Card>
        <Password />
        <Card sTitle="Admin" sSub="Tambah / reset admin lewat perintah python -m scripts.create_user" vIcon={KeyRound}>
          <div className="divide-y divide-slate-100">
            {v.Users.map((u) => (
              <div key={u.UserId} className="flex justify-between py-2 text-sm">
                <span className="text-slate-900">{u.DisplayName} <span className="text-xs text-slate-400">@{u.Username}</span></span>
                <span className="text-xs text-slate-400">{u.LastActive ? `aktif ${ago(u.LastActive)}` : 'belum pernah login'}</span>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </>
  )
}
