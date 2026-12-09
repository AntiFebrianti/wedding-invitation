// =========================
// POTONG MUSIK (bagian yang diputar di undangan)
// Admin memutar/menggeser pemutar, lalu menandai "Mulai" & "Selesai" dari posisi saat ini.
// Disimpan sebagai detik (NSTARTSEC/NENDSEC); file asli di Cloudinary tidak diubah.
// =========================
import { useEffect, useRef, useState } from 'react'
import { Flag, Headphones, RotateCcw, Save } from 'lucide-react'
import { applyRange, fmtSec, parseSec } from '../../shared/media.js'
import { useToast } from '../../shared/Toast.jsx'
import { Btn, sInputCls } from '../../shared/ui.jsx'
import { api } from '../../shared/useLoad.js'

export default function MusicTrim({ m, onSaved, onClose }) {
  const toast = useToast()
  const vRef = useRef(null)
  const [sStart, setStart] = useState(fmtSec(m.StartSec || 0))
  const [sEnd, setEnd] = useState(m.EndSec ? fmtSec(m.EndSec) : '')
  const [nDur, setDur] = useState(null)
  const [bBusy, setBusy] = useState(false)

  useEffect(() => () => vRef.current?.pause(), [])

  const nS = parseSec(sStart) ?? 0
  const nE = parseSec(sEnd)
  const sErr = Number.isNaN(nS) || Number.isNaN(nE) ? 'Format waktu menit:detik, mis. 1:05'
    : nE !== null && nE < nS + 5 ? 'Selesai minimal 5 detik setelah mulai'
      : nDur && (nS >= nDur || (nE && nE > nDur + 1)) ? `Durasi lagu hanya ${fmtSec(nDur)}` : ''

  const markNow = (fnSet) => fnSet(fmtSec(vRef.current?.currentTime || 0))
  const listen = () => {
    const a = vRef.current
    if (!a || sErr) return
    applyRange(a, nS, nE)
    a.currentTime = nS
    a.play().catch(() => toast.error('Audio tidak bisa diputar'))
  }
  const save = async (nStart, nEnd) => {
    setBusy(true)
    try {
      onSaved(await api.put(`/content/music/${m.MusicId}/range`, { startSec: nStart, endSec: nEnd }))
      toast.success(nEnd === null && !nStart ? 'Diputar dari awal sampai habis' : 'Bagian lagu disimpan')
      onClose()
    } catch (e) {
      toast.error(e.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="mt-2 w-full rounded-2xl border border-blue-100 bg-blue-50/50 p-3">
      <p className="mb-2 text-xs text-slate-600">Putar & geser pemutar, lalu tekan <b>Tandai mulai</b> / <b>Tandai selesai</b> di posisi yang diinginkan. Di undangan, bagian ini diputar berulang.</p>
      <audio ref={vRef} src={m.AudioUrl} controls preload="metadata" className="w-full" onLoadedMetadata={(e) => setDur(e.currentTarget.duration || null)} />
      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        <div className="flex items-center gap-2">
          <label className="w-14 text-xs text-slate-500" htmlFor={`ms-${m.MusicId}`}>Mulai</label>
          <input id={`ms-${m.MusicId}`} value={sStart} onChange={(e) => setStart(e.target.value)} placeholder="0:00" className={sInputCls + ' text-center'} style={{ width: 76, flex: 'none' }} />
          <Btn v="light" bSm className="whitespace-nowrap" onClick={() => markNow(setStart)}><Flag size={13} />Tandai mulai</Btn>
        </div>
        <div className="flex items-center gap-2">
          <label className="w-14 text-xs text-slate-500" htmlFor={`me-${m.MusicId}`}>Selesai</label>
          <input id={`me-${m.MusicId}`} value={sEnd} onChange={(e) => setEnd(e.target.value)} placeholder="habis" className={sInputCls + ' text-center'} style={{ width: 76, flex: 'none' }} />
          <Btn v="light" bSm className="whitespace-nowrap" onClick={() => markNow(setEnd)}><Flag size={13} />Tandai selesai</Btn>
        </div>
      </div>
      {sErr && <p className="mt-2 text-xs text-red-600">{sErr}</p>}
      <div className="mt-3 flex flex-wrap justify-end gap-2">
        <Btn v="light" bSm disabled={bBusy} onClick={() => save(0, null)}><RotateCcw size={13} />Dari awal sampai habis</Btn>
        <Btn v="light" bSm disabled={!!sErr} onClick={listen}><Headphones size={13} />Dengar hasil</Btn>
        <Btn v="dark" bSm disabled={!!sErr || bBusy} onClick={() => save(nS, nE)}><Save size={13} />Simpan</Btn>
      </div>
    </div>
  )
}
