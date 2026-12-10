// =========================
// MYWUDINV002 - TAMU & KONTAK: daftar, cari & filter, tambah/ubah, ubah massal, impor, salin link, pratinjau
// =========================
import { useMemo, useState } from 'react'
import { Copy, Crown, ExternalLink, Pencil, Plus, Printer, Search, Trash2, Upload, Users } from 'lucide-react'
import { PageHead } from '../../shared/AppLayout.jsx'
import { copyText } from '../../shared/copy.js'
import { inviteLink, sideNick, vRSVP_TEXT, vWA_TEXT } from '../../shared/format.js'
import { PagerBar, usePaged } from '../../shared/Paged.jsx'
import { useToast } from '../../shared/Toast.jsx'
import { Badge, Btn, Card, Select, Spinner, sInputCls } from '../../shared/ui.jsx'
import { api, useLoad } from '../../shared/useLoad.js'
import GroupResponses from './GroupResponses.jsx'
import GuestForm from './GuestForm.jsx'
import ImportModal from './ImportModal.jsx'

const vWA_TONE = { PENDING: 'gray', OPENED: 'warn', SENT: 'ok' }

export default function GuestsPage() {
  const toast = useToast()
  const { vData: aGuests, setData, bLoading, bBusy, reload, act } = useLoad('/guests')
  const { vData: vSet } = useLoad('/settings')
  const { vData: vContent } = useLoad('/content')
  const [sQuery, setQuery] = useState('')
  const [vFilter, setFilter] = useState({ cat: '', side: '', wa: '', rsvp: '', vip: '', type: '', print: '' })
  const [aSel, setSel] = useState([])
  const [vEdit, setEdit] = useState(null) // null = tutup, {} = baru, guest = ubah
  const [bImport, setImport] = useState(false)
  const [vGroupView, setGroupView] = useState(null)

  const aCats = vSet?.Categories || []
  const vCatName = Object.fromEntries(aCats.map((c) => [c.CategoryId, c.Name]))
  const vCouples = vContent?.Couples
  const sDomain = vContent?.Config?.Domain

  const aShown = useMemo(() => {
    const q = sQuery.trim().toLowerCase()
    return (aGuests || []).filter(
      (g) =>
        (!q || `${g.FullName} ${g.ContactName} ${g.WaNo}`.toLowerCase().includes(q)) &&
        (!vFilter.cat || String(g.CategoryId) === vFilter.cat) &&
        (!vFilter.side || g.Side === vFilter.side) &&
        (!vFilter.wa || g.WaStatus === vFilter.wa) &&
        (!vFilter.rsvp || (g.GuestType !== 'GROUP' && (vFilter.rsvp === 'NONE' ? !g.RsvpStatus : g.RsvpStatus === vFilter.rsvp))) &&
        (!vFilter.vip || (vFilter.vip === 'Y') === g.Vip) &&
        (!vFilter.type || g.GuestType === vFilter.type) &&
        (!vFilter.print || (vFilter.print === 'NOWA' ? g.GuestType !== 'GROUP' && !g.WaNo : (vFilter.print === 'Y') === g.Print)),
    )
  }, [aGuests, sQuery, vFilter])
  const p = usePaged(aShown, 20)

  if (bLoading || !aGuests || !vSet) return <Spinner />

  const setF = (sKey) => (e) => setFilter({ ...vFilter, [sKey]: e.target.value })
  const toggle = (iId) => setSel(aSel.includes(iId) ? aSel.filter((x) => x !== iId) : [...aSel, iId])
  const bAllPage = p.aPage.length > 0 && p.aPage.every((g) => aSel.includes(g.GuestId))
  const togglePage = () => setSel(bAllPage ? aSel.filter((x) => !p.aPage.some((g) => g.GuestId === x)) : [...new Set([...aSel, ...p.aPage.map((g) => g.GuestId)])])

  const save = async (vBody) => {
    const bNew = !vEdit?.GuestId
    const vOut = await act(() => (bNew ? api.post('/guests', vBody) : api.put(`/guests/${vEdit.GuestId}`, vBody)), bNew ? 'Tamu ditambahkan' : 'Tamu diperbarui', false)
    if (vOut) {
      setData(bNew ? [...aGuests, vOut] : aGuests.map((g) => (g.GuestId === vOut.GuestId ? vOut : g)))
      setEdit(null)
    }
  }
  const bulk = async (vBody, sOk) => {
    if (await act(() => api.post('/guests/bulk', { ids: aSel, ...vBody }), sOk, false)) {
      setSel([])
      reload()
    }
  }
  const remove = async () => {
    if (!window.confirm(`Hapus ${aSel.length} tamu? Link undangan mereka tidak bisa dibuka lagi.`)) return
    if (await act(() => api.post('/guests/delete', { ids: aSel }), 'Tamu dihapus', false)) {
      setSel([])
      reload()
    }
  }

  return (
    <>
      <PageHead
        sTitle="Tamu & Kontak"
        sSub={`${aGuests.filter((g) => g.GuestType !== 'GROUP').length} tamu · ${aGuests.filter((g) => g.GuestType === 'GROUP').length} grup · ${aGuests.filter((g) => g.Vip).length} VIP`}
        vRight={
          <div className="flex gap-2">
            <Btn v="light" onClick={() => setImport(true)}><Upload size={16} />Impor</Btn>
            <Btn v="dark" onClick={() => setEdit({})}><Plus size={16} />Tambah</Btn>
          </div>
        }
      />
      {!sDomain && <p className="mb-4 rounded-2xl bg-amber-50 p-3 text-xs text-amber-800">Domain undangan belum diisi (menu Konten). Link tamu belum bisa dibagikan.</p>}
      <Card>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-8">
          <div className="relative sm:col-span-2">
            <Search size={16} className="absolute left-3 top-3.5 text-slate-400" />
            <input className={sInputCls + ' pl-9'} placeholder="Cari nama / nomor" value={sQuery} onChange={(e) => setQuery(e.target.value)} />
          </div>
          <Select value={vFilter.cat} onChange={setF('cat')}><option value="">Semua kategori</option>{aCats.map((c) => <option key={c.CategoryId} value={c.CategoryId}>{c.Name}</option>)}</Select>
          <Select value={vFilter.side} onChange={setF('side')}><option value="">Semua pihak</option><option value="BRIDE">{sideNick(vCouples, 'BRIDE')}</option><option value="GROOM">{sideNick(vCouples, 'GROOM')}</option></Select>
          <Select value={vFilter.wa} onChange={setF('wa')}><option value="">Semua status WA</option>{Object.entries(vWA_TEXT).map(([k, s]) => <option key={k} value={k}>{s}</option>)}</Select>
          <Select value={vFilter.rsvp} onChange={setF('rsvp')}><option value="">Semua RSVP</option><option value="HADIR">Hadir</option><option value="TIDAK_HADIR">Tidak hadir</option><option value="NONE">Belum konfirmasi</option></Select>
          <Select value={vFilter.type} onChange={setF('type')}><option value="">Semua tipe</option><option value="PERSON">Perorangan</option><option value="GROUP">Grup WhatsApp</option></Select>
          <Select value={vFilter.print} onChange={setF('print')}><option value="">Semua (cetak)</option><option value="Y">Ikut dicetak</option><option value="N">Tidak dicetak</option><option value="NOWA">Tanpa WA</option></Select>
        </div>

        {aSel.length > 0 && (
          <div className="mt-4 flex flex-wrap items-center gap-2 rounded-2xl bg-slate-900 p-3 text-sm text-white">
            <b className="mr-1">{aSel.length} dipilih</b>
            {aSel.length < aShown.length && <button onClick={() => setSel(aShown.map((g) => g.GuestId))} className="mr-2 rounded-xl bg-blue-600 px-3 py-2 text-xs">Pilih semua {aShown.length} hasil filter</button>}
            <select className="rounded-xl bg-slate-800 px-3 py-2 text-xs" value="" onChange={(e) => e.target.value && bulk({ categoryId: Number(e.target.value) }, 'Kategori diubah')} aria-label="Pindah kategori">
              <option value="">Pindah kategori…</option>
              {aCats.map((c) => <option key={c.CategoryId} value={c.CategoryId}>{c.Name}</option>)}
            </select>
            <select className="rounded-xl bg-slate-800 px-3 py-2 text-xs" value="" onChange={(e) => e.target.value && bulk({ side: e.target.value }, 'Pihak diubah')} aria-label="Ubah pihak">
              <option value="">Ubah pihak…</option>
              <option value="BRIDE">{sideNick(vCouples, 'BRIDE')}</option>
              <option value="GROOM">{sideNick(vCouples, 'GROOM')}</option>
            </select>
            <select className="rounded-xl bg-slate-800 px-3 py-2 text-xs" value="" onChange={(e) => e.target.value && bulk({ religion: e.target.value }, 'Agama diubah')} aria-label="Ubah agama">
              <option value="">Ubah agama…</option>
              <option value="MUSLIM">Muslim</option>
              <option value="NONMUSLIM">Non-Muslim</option>
            </select>
            <select className="rounded-xl bg-slate-800 px-3 py-2 text-xs" value="" onChange={(e) => e.target.value && bulk({ companion: e.target.value }, 'Pendamping diubah')} aria-label="Ubah pendamping">
              <option value="">Ubah pendamping…</option>
              <option value="PARTNER">& Partner</option>
              <option value="FAMILY">& Keluarga</option>
              <option value="NONE">Tanpa</option>
            </select>
            <button onClick={() => bulk({ print: true }, 'Masuk daftar cetak')} className="rounded-xl bg-slate-800 px-3 py-2 text-xs">Ikut dicetak</button>
            <button onClick={() => bulk({ print: false }, 'Keluar dari daftar cetak (tamu tanpa WA tetap dicetak)')} className="rounded-xl bg-slate-800 px-3 py-2 text-xs">Tidak dicetak</button>
            <select className="rounded-xl bg-slate-800 px-3 py-2 text-xs" value="" onChange={(e) => e.target.value && bulk({ posterLang: e.target.value }, 'Bahasa poster diubah')} aria-label="Bahasa poster">
              <option value="">Bahasa poster…</option>
              <option value="EN">Inggris</option>
              <option value="ID">Indonesia</option>
            </select>
            <button onClick={() => bulk({ vip: true }, 'Ditandai VIP')} className="rounded-xl bg-slate-800 px-3 py-2 text-xs">Jadikan VIP</button>
            <button onClick={() => bulk({ vip: false }, 'Status VIP dihapus')} className="rounded-xl bg-slate-800 px-3 py-2 text-xs">Hapus VIP</button>
            <button onClick={remove} disabled={bBusy} className="ml-auto flex items-center gap-1 rounded-xl bg-red-600 px-3 py-2 text-xs"><Trash2 size={13} />Hapus</button>
          </div>
        )}

        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="border-b border-slate-200 text-xs text-slate-500">
              <tr>
                <th className="w-10 p-2.5"><input type="checkbox" className="h-4 w-4 accent-blue-600" checked={bAllPage} onChange={togglePage} aria-label="Pilih semua di halaman ini" /></th>
                <th className="p-2.5">Nama di undangan</th><th className="p-2.5">Kategori</th><th className="p-2.5">Pihak</th>
                <th className="p-2.5">WA</th><th className="p-2.5">RSVP</th><th className="p-2.5 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {p.aPage.map((g) => (
                <tr key={g.GuestId} className={aSel.includes(g.GuestId) ? 'bg-blue-50/50' : ''}>
                  <td className="p-2.5"><input type="checkbox" className="h-4 w-4 accent-blue-600" checked={aSel.includes(g.GuestId)} onChange={() => toggle(g.GuestId)} aria-label={`Pilih ${g.FullName}`} /></td>
                  <td className="p-2.5">
                    <p className="flex items-center gap-1.5 font-medium text-slate-900">{g.FullName}{g.GuestType === 'GROUP' && <Badge c="blue"><Users size={10} />Grup</Badge>}{g.Vip && <Badge c="dark"><Crown size={10} />VIP</Badge>}{g.Print ? <Badge c="warn"><Printer size={10} />Cetak {g.PosterLang}</Badge> : g.PosterLang === 'ID' && <Badge>Poster ID</Badge>}</p>
                    <p className="text-[11px] text-slate-400">{g.GuestType === 'GROUP' ? `${g.ContactName} · ±${g.EstPax || 'default'} org · kuota ${g.MaxResp} konfirmasi` : `${g.ContactName} · ${g.WaNo ? '+' + g.WaNo : 'tanpa WA'}`} · {g.Religion === 'MUSLIM' ? 'Muslim' : 'Non-Muslim'}</p>
                  </td>
                  <td className="p-2.5 text-xs">{vCatName[g.CategoryId] || '-'}</td>
                  <td className="p-2.5 text-xs">{sideNick(vCouples, g.Side)}</td>
                  <td className="p-2.5">{g.GuestType !== 'GROUP' && !g.WaNo ? <span className="text-xs text-slate-400">Undangan cetak</span> : <Badge c={vWA_TONE[g.WaStatus]}>{vWA_TEXT[g.WaStatus]}</Badge>}{g.InvOpenedAt && <p className="mt-1 text-[10px] text-slate-400">link dibuka</p>}</td>
                  <td className="p-2.5 text-xs">
                    {g.GuestType === 'GROUP'
                      ? <button onClick={() => setGroupView(g)} className="text-left text-blue-600 hover:underline">{g.Group.RespCount} konfirmasi · {g.Group.RespAttend} hadir ({g.Group.RespPax} org)</button>
                      : g.RsvpStatus ? <span className={g.RsvpPax > 4 ? 'font-semibold text-amber-700' : ''} title={g.RsvpPax > 4 ? 'Lebih dari 4 orang, cek kembali' : ''}>{vRSVP_TEXT[g.RsvpStatus]}{g.RsvpStatus === 'HADIR' ? ` (${g.RsvpPax} org)` : ''}</span> : <span className="text-slate-400">Belum</span>}
                  </td>
                  <td className="p-2.5">
                    <div className="flex justify-end gap-1">
                      <button onClick={() => copyText(inviteLink(sDomain, g.Token), toast, 'Link undangan')} className="grid h-8 w-8 place-items-center rounded-lg text-slate-500 hover:bg-slate-100" title="Salin link" aria-label="Salin link"><Copy size={15} /></button>
                      <a href={`/inv/${g.Token}?preview=1`} target="_blank" rel="noopener noreferrer" className="grid h-8 w-8 place-items-center rounded-lg text-slate-500 hover:bg-slate-100" title="Pratinjau undangan" aria-label="Pratinjau"><ExternalLink size={15} /></a>
                      <button onClick={() => setEdit(g)} className="grid h-8 w-8 place-items-center rounded-lg text-slate-500 hover:bg-slate-100" title="Ubah" aria-label="Ubah"><Pencil size={15} /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!aShown.length && <p className="py-10 text-center text-sm text-slate-400">{aGuests.length ? 'Tidak ada tamu yang cocok dengan filter.' : 'Belum ada tamu. Tambah satu per satu atau impor dari Excel.'}</p>}
        </div>
        <PagerBar p={p} />
      </Card>

      {vEdit && <GuestForm vGuest={vEdit.GuestId ? vEdit : null} aCategories={aCats} vCouples={vCouples} onSave={save} onClose={() => setEdit(null)} bBusy={bBusy} />}
      {vGroupView && <GroupResponses vGuest={vGroupView} onClose={() => setGroupView(null)} onChanged={reload} />}
      {bImport && <ImportModal aCategories={aCats} vCouples={vCouples} onClose={() => setImport(false)} onDone={() => { setImport(false); reload() }} />}
    </>
  )
}
