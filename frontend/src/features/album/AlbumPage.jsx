// =========================
// ALBUM FOTO TAMU (publik)
// - /album           : dari QR di meja -> tamu memilih folder Keluarga / Teman (diingat di HP)
// - /album/:sToken   : dari link undangan -> folder otomatis sesuai kategori tamu, nama tamu ikut tercatat
// - Ambil Foto (kamera HP) / Pilih dari Galeri -> antrean unggah dengan progres & coba lagi
// - Album di aplikasi tampil bila admin mengaktifkan "lihat album"; link Google Drive selalu tampil bila diisi
// =========================
import { useCallback, useEffect, useRef, useState } from 'react'
import { Camera, CheckCircle2, FolderOpen, ImagePlus, Loader2, RotateCw, TriangleAlert } from 'lucide-react'
import { useParams } from 'react-router-dom'
import { apiFetch } from '../../shared/api.service.js'
import { safeHref } from '../../shared/format.js'
import AlbumGrid from './AlbumGrid.jsx'
import { uploadAlbumPhoto } from './albumUpload.js'

const vLABEL = { KELUARGA: 'Keluarga', TEMAN: 'Teman' }
const sKEY_GROUP = 'mud.albumGroup'
const sKEY_NAME = 'mud.albumName'
const store = (k, v) => { try { localStorage.setItem(k, v) } catch { /* mode privat */ } }
const read = (k) => { try { return localStorage.getItem(k) || '' } catch { return '' } }
const nPARALLEL = 2

function Shell({ children }) {
  return <div className="min-h-full bg-[#050a14] bg-[radial-gradient(circle_at_20%_10%,rgba(29,78,216,.35),transparent_55%)] px-4 pb-10 pt-8 font-jakarta text-white"><div className="mx-auto max-w-md">{children}</div></div>
}

export default function AlbumPage() {
  const { sToken = '' } = useParams()
  const [v, setV] = useState(null)
  const [sError, setError] = useState('')
  const [sGroup, setGroup] = useState(() => read(sKEY_GROUP))
  const [sName, setName] = useState(() => read(sKEY_NAME))
  const [aPhotos, setPhotos] = useState([])
  const [bMore, setMore] = useState(false)
  const [bLoading, setLoading] = useState(false)
  const [aQueue, setQueue] = useState([])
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

  // Peringatan saat masih mengunggah lalu halaman ditutup
  const bBusy = aQueue.some((x) => x.sStatus === 'wait' || x.sStatus === 'up')
  useEffect(() => {
    if (!bBusy) return undefined
    const fn = (e) => { e.preventDefault(); e.returnValue = '' }
    window.addEventListener('beforeunload', fn)
    return () => window.removeEventListener('beforeunload', fn)
  }, [bBusy])

  const patch = (iId, vSet) => setQueue((a) => a.map((x) => (x.iId === iId ? { ...x, ...vSet } : x)))
  const pump = useCallback((aList) => {
    aList.forEach((x) => {
      if (vRunning.current >= nPARALLEL || x.sStatus !== 'wait' || x.bTaken) return
      x.bTaken = true
      vRunning.current += 1
      patch(x.iId, { sStatus: 'up', nPct: 0 })
      uploadAlbumPhoto(x.vFile, { sGroup: x.sGroup, sToken, sName: read(sKEY_NAME) }, (n) => patch(x.iId, { nPct: n }))
        .then((p) => {
          patch(x.iId, { sStatus: 'ok', vFile: null })
          if (x.sGroup === vView.current) setPhotos((a) => [p, ...a])
        })
        .catch((e) => patch(x.iId, { sStatus: 'err', sErr: e.message, bTaken: false }))
        .finally(() => { vRunning.current -= 1; setQueue((a) => { setTimeout(() => pump(a)); return a }) })
    })
  }, [sToken])

  const addFiles = (aFiles) => {
    const aNew = [...aFiles].map((f, i) => ({ iId: Date.now() + i, vFile: f, sLabel: f.name, sGroup, sStatus: 'wait', nPct: 0 }))
    setQueue((a) => { const aAll = [...aNew, ...a].slice(0, 200); setTimeout(() => pump(aAll)); return aAll })
  }
  const retry = (x) => setQueue((a) => { const aAll = a.map((y) => (y.iId === x.iId ? { ...y, sStatus: 'wait', sErr: '' } : y)); setTimeout(() => pump(aAll)); return aAll })
  const pick = (s) => { setGroup(s); store(sKEY_GROUP, s); load(s) }

  if (sError && !v) return <Shell><p className="pt-20 text-center text-sm text-slate-300">{sError}</p></Shell>
  if (!v) return <Shell><p className="pt-20 text-center text-sm text-slate-400">Memuat album…</p></Shell>

  const { Album: a, Guest: g } = v
  const aDrive = ['KELUARGA', 'TEMAN'].filter((k) => safeHref(a.Urls[k]))
  const nOk = aQueue.filter((x) => x.sStatus === 'ok').length
  return (
    <Shell>
      <header className="text-center">
        <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-sky-300">Album Foto Tamu</span>
        <h1 className="mt-1 font-display text-[32px] font-bold leading-tight">{v.Couple.Bride} <span className="font-amp font-normal italic text-sky-300">&amp;</span> {v.Couple.Groom}</h1>
        {v.Hashtag && <p className="text-xs text-slate-400">{v.Hashtag}</p>}
        <p className="mx-auto mt-3 max-w-xs text-[13px] leading-relaxed text-slate-300">{g ? `Halo, ${g.Name}! ` : ''}Bantu abadikan momen kami. Foto tersimpan dalam kualitas asli.</p>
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
          {!sGroup && <p className="mt-2 text-center text-[11px] text-amber-300">Pilih Keluarga atau Teman dulu.</p>}
          {!!aQueue.length && (
            <div className="mt-4 rounded-2xl border border-white/15 bg-white/5 p-3">
              <p className="mb-2 text-xs text-slate-300">{nOk}/{aQueue.length} terkirim{bBusy ? ' · jangan tutup halaman ini' : ''}</p>
              <ul className="max-h-48 space-y-1.5 overflow-y-auto">
                {aQueue.map((x) => (
                  <li key={x.iId} className="flex items-center gap-2 text-[12px]">
                    {x.sStatus === 'ok' && <CheckCircle2 size={15} className="shrink-0 text-emerald-400" />}
                    {x.sStatus === 'err' && <TriangleAlert size={15} className="shrink-0 text-amber-400" />}
                    {(x.sStatus === 'up' || x.sStatus === 'wait') && <Loader2 size={15} className={`shrink-0 text-sky-300 ${x.sStatus === 'up' ? 'animate-spin' : 'opacity-40'}`} />}
                    <span className="min-w-0 flex-1 truncate text-slate-200">{x.sStatus === 'err' ? x.sErr : x.sLabel}</span>
                    {x.sStatus === 'up' && <span className="tabular-nums text-slate-400">{x.nPct}%</span>}
                    {x.sStatus === 'err' && x.vFile && <button onClick={() => retry(x)} className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2 py-0.5 text-[11px]"><RotateCw size={11} />Coba lagi</button>}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      ) : (
        <p className="mt-5 rounded-2xl border border-white/15 bg-white/5 p-4 text-center text-xs text-slate-300">Unggah foto dibuka saat acara berlangsung.</p>
      )}

      {/* Album lengkap di Google Drive */}
      {!!aDrive.length && (
        <section className="mt-6 text-center">
          <p className="mb-2 text-xs text-slate-300">Album lengkap (Google Drive)</p>
          <div className={`grid gap-2 ${aDrive.length > 1 ? 'grid-cols-2' : ''}`}>
            {aDrive.map((k) => <a key={k} href={a.Urls[k]} target="_blank" rel="noopener noreferrer" className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/10 py-2.5 text-xs font-semibold hover:bg-white/20"><FolderOpen size={15} />{vLABEL[k]}</a>)}
          </div>
        </section>
      )}

      {/* Album di aplikasi */}
      {a.View && (
        <section className="mt-7">
          <div className="mb-3 grid grid-cols-2 gap-1 rounded-2xl bg-white/10 p-1">
            {['KELUARGA', 'TEMAN'].map((k) => (
              <button key={k} onClick={() => load(k)} className={`rounded-xl py-2 text-xs font-semibold ${v.Group === k ? 'bg-white text-slate-900' : 'text-slate-300'}`}>
                {vLABEL[k]} ({v.Counts?.[k] ?? 0})
              </button>
            ))}
          </div>
          {v.Group ? <AlbumGrid aPhotos={aPhotos} bMore={bMore} bLoading={bLoading} onMore={() => load(v.Group, aPhotos[aPhotos.length - 1]?.PhotoId)} />
            : <p className="py-8 text-center text-sm text-slate-400">Pilih folder untuk melihat foto.</p>}
        </section>
      )}
    </Shell>
  )
}
