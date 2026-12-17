// =========================
// ALBUM FOTO TAMU (publik)
// - /album           : dari QR di meja -> tamu memilih folder Keluarga / Teman (diingat di HP)
// - /album/:sToken   : dari link undangan -> folder otomatis sesuai kategori tamu, nama tamu ikut tercatat
// - Ambil Foto (kamera HP) / Pilih dari Galeri -> cap kecil nama + tanggal -> antrean unggah (progres, batal, hapus, coba lagi)
// - Buat Foto Berbingkai (bila diaktifkan admin): 1-3 foto dalam template -> hasil gabungan masuk antrean yang sama, tanpa cap
// - Album di aplikasi tampil bila admin mengaktifkan "lihat album"; link Google Drive selalu tampil bila diisi
// - Tamu hanya melihat folder kelompoknya (Keluarga tidak melihat album Teman, dan sebaliknya)
// - Dipakai juga di dalam undangan (AlbumView + onClose): tampil di bingkai HP dengan tombol tutup
// =========================
import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Camera, Frame, ImagePlus, X } from 'lucide-react'
import { useParams } from 'react-router-dom'
import { apiFetch } from '../../shared/api.service.js'
import { dateLabel, dayDateLabel } from './albumDates.js'
import DriveLink from './DriveLink.jsx'
import AlbumGrid from './AlbumGrid.jsx'
import AlbumQueue from './AlbumQueue.jsx'
import { deleteOwn, hasKey, uploadAlbumPhoto, warmUp } from './albumUpload.js'

const vLABEL = { KELUARGA: 'Keluarga', TEMAN: 'Teman' }
const sKEY_GROUP = 'mud.albumGroup'
const sKEY_NAME = 'mud.albumName'
const store = (k, v) => { try { localStorage.setItem(k, v) } catch { /* mode privat */ } }
const read = (k) => { try { return localStorage.getItem(k) || '' } catch { return '' } }
const nPARALLEL = 2
const FrameMaker = lazy(() => import('./FrameMaker.jsx'))

function Shell({ onClose, sTheme, children }) {
  return (
    <div data-theme={sTheme === 'BLUSH' ? 'blush' : undefined} className="inv-bg album-glow min-h-full px-4 pb-10 pt-8 font-jakarta text-white">
      {onClose && (
        <div className="sticky top-0 z-20 -mx-4 -mt-8 mb-4 flex justify-end album-top px-3 pb-3 pt-9">
          <button onClick={onClose} aria-label="Tutup album" title="Tutup album" className="grid h-9 w-9 place-items-center rounded-full border border-white/25 bg-slate-950/75 text-white backdrop-blur-md hover:bg-blue-600"><X size={17} /></button>
        </div>
      )}
      <div className="mx-auto max-w-md">{children}</div>
    </div>
  )
}

export default function AlbumPage() {
  const { sToken = '' } = useParams()
  return <AlbumView sToken={sToken} />
}

export function AlbumView({ sToken = '', onClose }) {
  const [v, setV] = useState(null)
  const [sError, setError] = useState('')
  const [sGroup, setGroup] = useState(() => read(sKEY_GROUP))
  const [sName, setName] = useState(() => read(sKEY_NAME))
  const [aPhotos, setPhotos] = useState([])
  const [bMore, setMore] = useState(false)
  const [bLoading, setLoading] = useState(false)
  const [aQueue, setQueue] = useState([])
  const [bFrame, setFrame] = useState(false)
  const vRunning = useRef(0)
  const vView = useRef('')   // folder yang sedang dilihat di grid
  const vCam = useRef(null)
  const vGal = useRef(null)

  const load = useCallback(async (sG, iBefore) => {
    setLoading(true)
    try {
      const q = new URLSearchParams({ ...(sToken ? { t: sToken } : {}), ...(sG ? { g: sG } : {}), ...(iBefore ? { before: iBefore } : {}) })
      const d = await apiFetch(`/album/public?${q}`, { bSkipAuthRedirect: true })
      setV(d)
      vView.current = d.Group || ''
      vMark.current = { sNames: [d.Couple.Bride, d.Couple.Groom].filter(Boolean).join(' & '), sDate: dateLabel(d.EventDate) }
      setPhotos((a) => (iBefore ? [...a, ...d.Photos] : d.Photos))
      setMore(d.More)
      return d
    } catch (e) {
      setError(e.message)
      return null
    } finally {
      setLoading(false)
    }
  }, [sToken])

  // Tamu dari link undangan: folder dari kategori tamu, bukan pilihan tersimpan
  useEffect(() => { load(sToken ? '' : read(sKEY_GROUP)).then((d) => d?.Guest && setGroup(d.Guest.Group)) }, [load, sToken])

  // Siapkan unggahan lebih awal (font cap + signature) begitu folder diketahui
  const bUpload = !!v?.Album?.Upload
  useEffect(() => { if (bUpload && sGroup) warmUp(sGroup) }, [bUpload, sGroup])

  // Peringatan saat masih mengunggah lalu halaman ditutup
  const bBusy = aQueue.some((x) => x.sStatus === 'wait' || x.sStatus === 'up')
  useEffect(() => {
    if (!bBusy) return undefined
    const fn = (e) => { e.preventDefault(); e.returnValue = '' }
    window.addEventListener('beforeunload', fn)
    return () => window.removeEventListener('beforeunload', fn)
  }, [bBusy])

  const patch = (iId, vSet) => setQueue((a) => a.map((x) => (x.iId === iId ? { ...x, ...vSet } : x)))
  const drop = (iId) => setQueue((a) => {
    const x = a.find((y) => y.iId === iId)
    if (x?.sThumb) URL.revokeObjectURL(x.sThumb)
    return a.filter((y) => y.iId !== iId)
  })
  const vMark = useRef(null)
  const pump = useCallback((aList) => {
    aList.forEach((x) => {
      if (vRunning.current >= nPARALLEL || x.sStatus !== 'wait' || x.bTaken) return
      x.bTaken = true
      vRunning.current += 1
      patch(x.iId, { sStatus: 'up', nPct: 0 })
      uploadAlbumPhoto(x.vFile, { sGroup: x.sGroup, sToken, sName: read(sKEY_NAME), vMark: x.bNoMark ? null : vMark.current }, (n) => patch(x.iId, { nPct: n }), x.vCtl)
        .then((p) => {
          if (x.vCtl.bCancel) { deleteOwn(p.PhotoId).catch(() => {}); return }   // batal tepat saat selesai
          patch(x.iId, { sStatus: 'ok', vFile: null, iPhotoId: p.PhotoId })
          if (x.sGroup === vView.current) {
            setPhotos((a) => [p, ...a])
            setV((d) => (d ? { ...d, Count: (d.Count || 0) + 1 } : d))   // angka "Foto tamu (n)" ikut bertambah
          }
        })
        .catch((e) => { if (!e.bCancel) patch(x.iId, { sStatus: 'err', sErr: e.message, bTaken: false }) })
        .finally(() => { vRunning.current -= 1; setQueue((a) => { setTimeout(() => pump(a)); return a }) })
    })
  }, [sToken])

  // bNoMark: foto berbingkai (nama & tanggal sudah ada di bingkai)
  const addFiles = (aFiles, bNoMark = false) => {
    const aNew = [...aFiles].map((f, i) => ({ iId: Date.now() + i, vFile: f, sLabel: f.name, sThumb: URL.createObjectURL(f), sGroup, sStatus: 'wait', nPct: 0, vCtl: { bCancel: false }, bNoMark }))
    setQueue((a) => { const aAll = [...aNew, ...a].slice(0, 200); setTimeout(() => pump(aAll)); return aAll })
  }
  const retry = (x) => setQueue((a) => { const aAll = a.map((y) => (y.iId === x.iId ? { ...y, sStatus: 'wait', sErr: '', vCtl: { bCancel: false } } : y)); setTimeout(() => pump(aAll)); return aAll })
  const cancel = (x) => { x.vCtl.bCancel = true; x.vCtl.fnAbort?.(); drop(x.iId) }
  const removeOwn = async (iPhotoId, iQueueId) => {
    if (!window.confirm('Hapus foto ini dari album?')) return
    if (iQueueId) patch(iQueueId, { sStatus: 'del' })
    try {
      await deleteOwn(iPhotoId)
      if (aPhotos.some((p) => p.PhotoId === iPhotoId)) setV((d) => (d ? { ...d, Count: Math.max(0, (d.Count || 0) - 1) } : d))
      setPhotos((a) => a.filter((p) => p.PhotoId !== iPhotoId))
      if (iQueueId) drop(iQueueId)
    } catch (e) {
      if (iQueueId) patch(iQueueId, { sStatus: 'ok' })
      window.alert(e.message || 'Foto gagal dihapus')
    }
  }
  const vFrameText = useMemo(() => (v ? { sNames: [v.Couple.Bride, v.Couple.Groom].filter(Boolean).join(' & '), sDate: dayDateLabel(v.EventDate), sTag: v.Hashtag || '' } : null), [v])
  const pick = (s) => { setGroup(s); store(sKEY_GROUP, s); load(s) }

  // Tutup album (versi di dalam undangan): unggahan yang belum selesai ikut terhenti
  const close = onClose && (() => (!bBusy || window.confirm('Unggahan belum selesai. Tutup album?')) && onClose())

  if (sError && !v) return <Shell onClose={close}><p className="pt-20 text-center text-sm text-slate-300">{sError}</p></Shell>
  if (!v) return <Shell onClose={close}><p className="pt-20 text-center text-sm text-slate-400">Memuat album…</p></Shell>

  const { Album: a, Guest: g } = v
  return (
    <Shell onClose={close} sTheme={v.Theme}>
      <header className="text-center">
        <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-sky-300">Album Foto Tamu</span>
        <h1 className="mt-1 font-display text-[32px] font-bold leading-tight">{v.Couple.Bride} <span className="font-amp font-normal italic text-sky-300">&amp;</span> {v.Couple.Groom}</h1>
        {v.Hashtag && <p className="text-xs text-slate-400">{v.Hashtag}</p>}
        <p className="mx-auto mt-3 max-w-xs text-[13px] leading-relaxed text-slate-300">{g ? `Halo, ${g.Name}! ` : ''}Bantu abadikan momen kami dari sudut pandangmu.</p>
      </header>

      {/* Pilih folder: hanya untuk tamu dari QR meja */}
      {!g && (
        <div className="mt-6 rounded-2xl border border-white/15 bg-white/5 p-4">
          <p className="mb-2 text-center text-xs text-slate-300">Kamu tamu dari pihak…</p>
          <div className="grid grid-cols-2 gap-2">
            {['KELUARGA', 'TEMAN'].map((k) => <button key={k} onClick={() => pick(k)} className={`rounded-xl py-3 text-sm font-semibold ${sGroup === k ? 'bg-sky-500 text-white' : 'border border-white/20 bg-white/10 text-slate-200'}`}>{vLABEL[k]}</button>)}
          </div>
          {a.Upload && <input value={sName} onChange={(e) => { setName(e.target.value); store(sKEY_NAME, e.target.value) }} maxLength={40} placeholder="Nama kamu (opsional)" className="mt-3 w-full rounded-xl border border-white/20 bg-white/10 px-3 py-2.5 text-base text-white placeholder:text-slate-400 focus:border-sky-400 focus:outline-none sm:text-sm" />}
        </div>
      )}
      {g && <p className="mt-4 text-center text-[11px] text-slate-400">Foto kamu masuk ke folder <b className="text-sky-300">{vLABEL[g.Group]}</b></p>}

      {/* Unggah */}
      {a.Upload ? (
        <section className="mt-5">
          <input ref={vCam} type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => { addFiles(e.target.files); e.target.value = '' }} />
          <input ref={vGal} type="file" accept="image/*" multiple className="hidden" onChange={(e) => { addFiles(e.target.files); e.target.value = '' }} />
          <div className="grid grid-cols-2 gap-2">
            <button disabled={!sGroup} onClick={() => vCam.current?.click()} className="flex flex-col items-center gap-1.5 rounded-2xl bg-sky-500 py-5 text-sm font-semibold shadow-lg shadow-sky-500/25 disabled:opacity-40"><Camera size={26} />Ambil Foto</button>
            <button disabled={!sGroup} onClick={() => vGal.current?.click()} className="flex flex-col items-center gap-1.5 rounded-2xl border border-white/20 bg-white/10 py-5 text-sm font-semibold disabled:opacity-40"><ImagePlus size={26} />Pilih dari Galeri</button>
          </div>
          {a.Frame && <button disabled={!sGroup} onClick={() => setFrame(true)} className="mt-2 flex w-full items-center justify-center gap-2 rounded-2xl border border-white/20 bg-white/10 py-3 text-sm font-semibold disabled:opacity-40"><Frame size={18} />Buat Foto Berbingkai</button>}
          {!sGroup && <p className="mt-2 text-center text-[11px] text-amber-300">Pilih Keluarga atau Teman dulu.</p>}
          {bFrame && <Suspense fallback={null}><FrameMaker vText={vFrameText} onClose={() => setFrame(false)} onDone={(f) => { setFrame(false); addFiles([f], true) }} /></Suspense>}
          <AlbumQueue aQueue={aQueue} bBusy={bBusy} onCancel={cancel} onRetry={retry} onDelete={(x) => removeOwn(x.iPhotoId, x.iId)} />
        </section>
      ) : (
        <p className="mt-5 rounded-2xl border border-white/15 bg-white/5 p-4 text-center text-xs text-slate-300">Unggah foto dibuka saat acara berlangsung.</p>
      )}

      {/* Album lengkap di Google Drive (hanya folder kelompok tamu) */}
      <DriveLink vDrive={a.Drive} />

      {/* Album di aplikasi */}
      {a.View && (
        <section className="mt-7">
          {v.Group && <p className="mb-3 text-center text-xs text-slate-300">Foto tamu · {vLABEL[v.Group]} ({v.Count})</p>}
          {v.Group ? <AlbumGrid aPhotos={aPhotos} fnCanDelete={(p) => a.Upload && hasKey(p.PhotoId)} onDelete={(p) => removeOwn(p.PhotoId)} bMore={bMore} bLoading={bLoading} onMore={() => load(v.Group, aPhotos[aPhotos.length - 1]?.PhotoId)} />
            : <p className="py-8 text-center text-sm text-slate-400">Pilih folder untuk melihat foto.</p>}
        </section>
      )}
    </Shell>
  )
}
