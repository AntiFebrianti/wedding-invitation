// =========================
// FOTO SAMPUL / LATAR (slot berurutan) & MUSIK LATAR (judul + file audio per judul, volume)
// =========================
import { useRef, useState } from 'react'
import { Image as ImageIcon, Music, Pause, Play, Plus, Scissors, Trash2, Upload } from 'lucide-react'
import FocusPicker, { FocusButton } from '../../shared/FocusPicker.jsx'
import { fmtSec, focusStyle, nMAX_AUDIO_MB, readFocus, uploadMedia } from '../../shared/media.js'
import { useToast } from '../../shared/Toast.jsx'
import { Badge, Btn, Card, Input } from '../../shared/ui.jsx'
import { api } from '../../shared/useLoad.js'
import MusicTrim from './MusicTrim.jsx'

export function PhotoSet({ sKey, nMax, aUrls, onSave, sTitle, sSub }) {
  const toast = useToast()
  const [bUp, setUp] = useState(false)
  const [iFocus, setFocus] = useState(null)
  const onAdd = async (e) => {
    const aFiles = [...(e.target.files || [])].slice(0, nMax - aUrls.length)
    e.target.value = ''
    if (!aFiles.length) return
    setUp(true)
    const aNew = []
    try {
      for (const vFile of aFiles) aNew.push(await uploadMedia(vFile, 'photo', 1600))
    } catch (vError) {
      toast.error(vError.message)
    }
    if (aNew.length) await onSave({ [sKey]: [...aUrls, ...aNew] }, `${aNew.length} foto ditambahkan`)
    setUp(false)
  }
  const move = (i, d) => {
    const a = [...aUrls]
    ;[a[i], a[i + d]] = [a[i + d], a[i]]
    onSave({ [sKey]: a }, 'Urutan disimpan')
  }
  const bFull = aUrls.length >= nMax
  return (
    <Card sTitle={sTitle} sSub={sSub} vIcon={ImageIcon}
      vRight={
        <label className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium ${bFull || bUp ? 'cursor-not-allowed bg-slate-100 text-slate-400' : 'cursor-pointer bg-blue-600 text-white hover:bg-blue-700'}`}>
          <Upload size={14} />{bUp ? 'Mengunggah…' : `Unggah (${aUrls.length}/${nMax})`}
          <input type="file" accept="image/*" multiple className="hidden" disabled={bFull || bUp} onChange={onAdd} />
        </label>
      }>
      {!aUrls.length && <p className="rounded-xl bg-amber-50 p-3 text-xs text-amber-800">Belum ada foto; undangan memakai foto contoh.</p>}
      <div className="grid grid-cols-3 gap-3 sm:grid-cols-5">
        {aUrls.map((sUrl, i) => (
          <figure key={sUrl} className="relative">
            <img src={sUrl} alt="" className="aspect-[9/16] w-full rounded-xl object-cover ring-1 ring-slate-200" style={focusStyle(sUrl)} />
            <button onClick={() => onSave({ [sKey]: aUrls.filter((_, j) => j !== i) }, 'Foto dihapus')} aria-label="Hapus foto" className="absolute right-1.5 top-1.5 grid h-7 w-7 place-items-center rounded-full bg-white/90 text-red-600 shadow"><Trash2 size={13} /></button>
            <span className="absolute left-1.5 top-1.5"><FocusButton bSet={readFocus(sUrl).bSet} onClick={() => setFocus(i)} /></span>
            <div className="absolute inset-x-1.5 bottom-1.5 flex items-center justify-between">
              <span className="rounded-md bg-slate-900/70 px-1.5 text-[10px] text-white">{i + 1}</span>
              <span className="flex gap-1">
                {i > 0 && <button onClick={() => move(i, -1)} className="rounded-md bg-white/90 px-1.5 text-xs" aria-label="Geser kiri">‹</button>}
                {i < aUrls.length - 1 && <button onClick={() => move(i, 1)} className="rounded-md bg-white/90 px-1.5 text-xs" aria-label="Geser kanan">›</button>}
              </span>
            </div>
          </figure>
        ))}
      </div>
      {iFocus !== null && aUrls[iFocus] && (
        <FocusPicker sUrl={aUrls[iFocus]} onClose={() => setFocus(null)}
          onSave={(sNew) => onSave({ [sKey]: aUrls.map((s, j) => (j === iFocus ? sNew : s)) }, 'Titik fokus disimpan')} />
      )}
    </Card>
  )
}

export function MusicCard({ vCfg, aMusic, onSaveCfg, onMusic }) {
  const toast = useToast()
  const vAudio = useRef(null)
  const [iPlaying, setPlaying] = useState(null)
  const [iUp, setUp] = useState(null)
  const [sNew, setNew] = useState('')
  const [iTrim, setTrim] = useState(null)
  const [nVol, setVol] = useState(vCfg.MusicVol ?? 60)

  const play = (m) => {
    if (!vAudio.current) vAudio.current = new Audio()
    if (iPlaying === m.MusicId) {
      vAudio.current.pause()
      setPlaying(null)
      return
    }
    vAudio.current.src = m.AudioUrl
    vAudio.current.volume = nVol / 100
    vAudio.current.play().then(() => setPlaying(m.MusicId)).catch(() => toast.error('Audio tidak bisa diputar'))
  }
  const run = async (fnCall, sOk) => {
    try {
      onMusic(await fnCall())
      if (sOk) toast.success(sOk)
    } catch (e) {
      toast.error(e.message)
    }
  }
  const onFile = async (m, e) => {
    const vFile = e.target.files?.[0]
    e.target.value = ''
    if (!vFile) return
    setUp(m.MusicId)
    try {
      const sUrl = await uploadMedia(vFile, 'music')
      await run(() => api.put(`/content/music/${m.MusicId}`, { title: m.Title, audioUrl: sUrl }), 'File musik diunggah')
    } catch (vError) {
      toast.error(vError.message)
    } finally {
      setUp(null)
    }
  }

  return (
    <Card sTitle="Musik latar" sSub={`Diputar setelah tamu menekan Buka Undangan (browser memblokir putar otomatis). Unggah MP3 maks. ${nMAX_AUDIO_MB} MB per judul.`} vIcon={Music}>
      <div className="divide-y divide-slate-100">
        {aMusic.map((m) => {
          const bActive = vCfg.MusicId === m.MusicId
          return (
            <div key={m.MusicId} className="flex flex-wrap items-center gap-2 py-2.5">
              <input type="radio" name="music" className="h-4 w-4 accent-blue-600" checked={bActive} disabled={!m.AudioUrl} onChange={() => onSaveCfg({ musicId: m.MusicId }, `Musik "${m.Title}" dipakai`)} aria-label={`Pakai ${m.Title}`} />
              <p className="min-w-[180px] flex-1 text-sm text-slate-900">{m.Title} {bActive && <Badge c="blue">Dipakai</Badge>} {!m.AudioUrl && <Badge c="warn">Belum ada file</Badge>}
                {m.AudioUrl && (m.StartSec > 0 || m.EndSec) && <span className="ml-1 text-[11px] text-slate-500">· diputar {fmtSec(m.StartSec)}–{m.EndSec ? fmtSec(m.EndSec) : 'habis'}</span>}</p>
              {m.AudioUrl && <button onClick={() => setTrim(iTrim === m.MusicId ? null : m.MusicId)} className={`grid h-8 w-8 place-items-center rounded-lg hover:bg-slate-100 ${iTrim === m.MusicId ? 'bg-blue-50 text-blue-700' : 'text-slate-600'}`} aria-label="Atur bagian lagu" title="Atur bagian lagu yang diputar"><Scissors size={15} /></button>}
              {m.AudioUrl && <button onClick={() => play(m)} className="grid h-8 w-8 place-items-center rounded-lg text-slate-600 hover:bg-slate-100" aria-label="Dengarkan">{iPlaying === m.MusicId ? <Pause size={15} /> : <Play size={15} />}</button>}
              <label className={`inline-flex cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium ${iUp === m.MusicId ? 'bg-slate-100 text-slate-400' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}`}>
                <Upload size={13} />{iUp === m.MusicId ? 'Mengunggah…' : m.AudioUrl ? 'Ganti file' : 'Unggah file'}
                <input type="file" accept="audio/*" className="hidden" onChange={(e) => onFile(m, e)} disabled={iUp !== null} />
              </label>
              <button onClick={() => window.confirm(`Hapus "${m.Title}"?`) && run(() => api.del(`/content/music/${m.MusicId}`), 'Musik dihapus')} className="grid h-8 w-8 place-items-center rounded-lg text-slate-400 hover:bg-red-50 hover:text-red-600" aria-label="Hapus"><Trash2 size={15} /></button>
              {iTrim === m.MusicId && <MusicTrim m={m} onSaved={onMusic} onClose={() => setTrim(null)} />}
            </div>
          )
        })}
      </div>
      <div className="mt-3 flex gap-2">
        <Input placeholder="Judul lagu baru" value={sNew} onChange={(e) => setNew(e.target.value)} maxLength={100} />
        <Btn v="light" disabled={!sNew.trim()} onClick={() => run(() => api.post('/content/music', { title: sNew.trim() }), 'Judul ditambahkan').then(() => setNew(''))}><Plus size={16} />Tambah</Btn>
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <label htmlFor="music-vol" className="text-xs font-medium text-slate-600">Volume awal: {nVol}%</label>
        <input id="music-vol" type="range" min={10} max={100} step={5} value={nVol} onChange={(e) => { setVol(Number(e.target.value)); if (vAudio.current) vAudio.current.volume = Number(e.target.value) / 100 }} className="w-48 accent-blue-600" />
        {nVol !== vCfg.MusicVol && <Btn v="dark" bSm onClick={() => onSaveCfg({ musicVol: nVol }, 'Volume disimpan')}>Simpan volume</Btn>}
      </div>
      <p className="mt-3 rounded-xl bg-slate-50 p-3 text-[11px] text-slate-500">Lagu populer dilindungi hak cipta. Untuk undangan publik, versi instrumental bebas royalti lebih aman.</p>
    </Card>
  )
}
