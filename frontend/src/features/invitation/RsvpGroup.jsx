// =========================
// RSVP UNDANGAN GRUP: setiap anggota grup mengisi nama & kehadirannya sendiri
// Kunci isian disimpan di browser pengisi (localStorage) agar bisa mengubah isiannya sendiri nanti.
// =========================
import { useState } from 'react'
import { CheckCircle2, Send, Users } from 'lucide-react'
import { apiFetch } from '../../shared/api.service.js'
import { useToast } from '../../shared/Toast.jsx'
import { Reveal, useInv } from './motion.jsx'
import PaxPicker from './PaxPicker.jsx'

const sKEY_PREFIX = 'mud.rk.'
export function readRespKey(sToken) {
  try {
    return localStorage.getItem(sKEY_PREFIX + sToken) || ''
  } catch {
    return ''
  }
}
function writeRespKey(sToken, sKey) {
  try {
    localStorage.setItem(sKEY_PREFIX + sToken, sKey)
  } catch {
    /* penyimpanan browser tidak tersedia: isian tetap tersimpan, hanya tidak bisa diubah dari perangkat ini */
  }
}

export default function RsvpGroup({ sGlassIn }) {
  const toast = useToast()
  const { vInv, setInv, sToken } = useInv()
  const g = vInv.Guest
  const vMine = g.MyResponse
  const [bEdit, setEdit] = useState(!vMine)
  const [sName, setName] = useState(vMine?.Name || '')
  const [sStatus, setStatus] = useState(vMine?.Status || 'HADIR')
  const [nPax, setPax] = useState(vMine?.Pax || 1)
  const [sWish, setWish] = useState(g.MyWish || '') // ucapan sendiri sebelumnya (diganti, bukan ditambah)
  const [bBusy, setBusy] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    setBusy(true)
    try {
      const vOut = await apiFetch(`/invitation/${encodeURIComponent(sToken)}/rsvp`, {
        sMethod: 'POST',
        vBody: { name: sName.trim(), status: sStatus, pax: sStatus === 'HADIR' ? Number(nPax) : 0, wish: sWish.trim(), respKey: vMine?.Key || readRespKey(sToken) },
        bSkipAuthRedirect: true,
      })
      if (vOut.Guest.MyResponse?.Key) writeRespKey(sToken, vOut.Guest.MyResponse.Key)
      setInv({ ...vInv, Guest: vOut.Guest, Wishes: vOut.Wishes })
      setWish(vOut.Guest.MyWish || '')
      setEdit(false)
      toast.success('Terima kasih! Konfirmasi tersimpan.')
    } catch (vError) {
      toast.error(vError.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <p className="mb-3 flex items-center justify-center gap-1.5 text-center text-[11px] text-slate-300"><Users size={13} className="text-sky-300" />{g.RespCount} anggota grup sudah konfirmasi · {g.RespAttend} hadir</p>
      {!bEdit && vMine ? (
        <div className="g-card rounded-2xl p-4 text-center">
          <CheckCircle2 className="mx-auto text-emerald-300" />
          <p className="mt-2 text-[13px] text-slate-100">Terima kasih, <b>{vMine.Name}</b>.<br />Status: <b>{vMine.Status === 'HADIR' ? `Hadir · ${vMine.Pax} orang` : 'Tidak hadir'}</b></p>
          <button onClick={() => { setWish(g.MyWish || ''); setEdit(true) }} className="mt-3 rounded-xl border border-white/25 bg-white/15 px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/25">Ubah konfirmasi</button>
        </div>
      ) : (
        <Reveal><form onSubmit={submit} className="space-y-2.5">
          <input className={sGlassIn} value={sName} onChange={(e) => setName(e.target.value)} placeholder="Nama Anda" maxLength={60} required aria-label="Nama Anda" />
          <div className="grid grid-cols-2 gap-2">
            {[['HADIR', 'Hadir'], ['TIDAK_HADIR', 'Tidak Hadir']].map(([k, s]) => (
              <button type="button" key={k} onClick={() => setStatus(k)} className={`rounded-xl border px-3 py-2.5 text-xs font-semibold transition ${sStatus === k ? 'border-sky-400 bg-blue-600/80 text-white' : 'border-white/20 bg-white/10 text-slate-200 hover:bg-white/20'}`}>{s}</button>
            ))}
          </div>
          {sStatus === 'HADIR' && <PaxPicker nValue={Number(nPax)} onChange={setPax} />}
          <textarea className={sGlassIn + ' min-h-[80px]'} value={sWish} onChange={(e) => setWish(e.target.value)} maxLength={400} placeholder="Tulis doa & ucapan terbaik untuk mempelai (opsional)" />
          {g.MyWish && <p className="-mt-1 text-left text-[10px] text-slate-300">Ucapan Anda sebelumnya akan diganti dengan isi kolom ini. Kosongkan untuk menghapus.</p>}
          <button type="submit" disabled={bBusy || sName.trim().length < 2} className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-blue-600/90 px-4 py-2.5 text-xs font-bold text-white shadow transition hover:bg-blue-600 disabled:opacity-60"><Send size={14} />{bBusy ? 'Mengirim…' : 'Kirim Konfirmasi & Ucapan'}</button>
        </form></Reveal>
      )}
    </>
  )
}
