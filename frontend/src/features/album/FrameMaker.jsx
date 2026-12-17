// =========================
// PEMBUAT FOTO BERBINGKAI (tamu)
// - Pilih template (Koran / Minimalis / Elegan), Portrait / Landscape, 1–3 foto
// - Ketuk kotak kosong -> langsung buka galeri; tombol Kamera/Galeri untuk kotak terpilih (galeri bisa pilih beberapa: mengisi kotak kosong berurutan)
// - Geser foto untuk atur posisi, cubit (2 jari) / slider untuk zoom
// - "Unggah ke Album" -> hasil gabungan masuk antrean unggah biasa (tanpa cap, teks sudah di bingkai)
// Dimuat terpisah (lazy) agar font & gambar template tidak membebani album/undangan.
// =========================
import { useCallback, useEffect, useRef, useState } from 'react'
import { Camera, ImagePlus, Loader2, Trash2, Upload, X } from 'lucide-react'
import { aTEMPLATES, drawFrame, frameSize, slotView } from './albumFrames.js'
import { loadFrameAssets } from './frameAssets.js'
import { exportFrame, freeSlot, loadSlot } from './framePhoto.js'

const Chip = ({ bOn, onClick, children }) => (
  <button onClick={onClick} className={`rounded-full px-3.5 py-1.5 text-xs font-semibold ${bOn ? 'bg-sky-500 text-white' : 'border border-white/20 bg-white/10 text-slate-200'}`}>{children}</button>
)

export default function FrameMaker({ vText, onDone, onClose }) {
  const [vAssets, setAssets] = useState(null)
  const [sErr, setErr] = useState('')
  const [sTpl, setTpl] = useState('KORAN')
  const [bLand, setLand] = useState(false)
  const [n, setN] = useState(1)
  const [iSel, setSel] = useState(0)
  const [, setTick] = useState(0)
  const [sBusy, setBusy] = useState('')
  const [nCss, setCss] = useState(300)
  const vSlots = useRef([null, null, null])
  const vRects = useRef([])
  const vCanvas = useRef(null)
  const vWrap = useRef(null)
  const vCam = useRef(null)
  const vGal = useRef(null)
  const vTouch = useRef({ aPts: new Map() })
  const vRaf = useRef(0)
  const vRoot = useRef(null)
  const { w: W, h: H } = frameSize(bLand)

  useEffect(() => { loadFrameAssets().then(setAssets).catch(() => setErr('Template gagal dimuat. Periksa koneksi lalu coba lagi.')) }, [])
  useEffect(() => () => vSlots.current.forEach(freeSlot), [])
  // Kunci gulir halaman di belakang selama pembuat bingkai terbuka
  useEffect(() => { const s = document.body.style.overflow; document.body.style.overflow = 'hidden'; return () => { document.body.style.overflow = s } }, [])

  // Ukuran pratinjau: selebar wadah, tinggi maks 45% wadah (di undangan wadahnya bingkai HP, bukan layar penuh)
  // agar tombol tetap terlihat dan masih ada ruang untuk menggulir di luar pratinjau
  useEffect(() => {
    const fit = () => setCss(Math.min(vWrap.current?.clientWidth || 300, ((vRoot.current?.clientHeight || window.innerHeight) * 0.45 * W) / H))
    fit()
    window.addEventListener('resize', fit)
    return () => window.removeEventListener('resize', fit)
  }, [W, H])

  const draw = useCallback(() => {
    const c = vCanvas.current
    if (!c || !vAssets) return
    const nDpr = Math.min(2, window.devicePixelRatio || 1)
    const nPx = Math.round(nCss * nDpr)
    if (c.width !== nPx) { c.width = nPx; c.height = Math.round((nPx * H) / W) }
    const ctx = c.getContext('2d')
    ctx.clearRect(0, 0, c.width, c.height)
    vRects.current = drawFrame(ctx, { sTpl, bLand, n, aSlots: vSlots.current, vText, vAssets, nScale: c.width / W })
    // tanda kotak terpilih
    const r = vRects.current[iSel]
    if (r && n > 1) {
      const k = c.width / W
      ctx.save(); ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 3 * nDpr; ctx.setLineDash([8 * nDpr, 6 * nDpr])
      ctx.strokeRect(r.x * k, r.y * k, r.w * k, r.h * k); ctx.restore()
    }
  }, [vAssets, sTpl, bLand, n, vText, nCss, W, H, iSel])
  useEffect(() => { draw() })
  const redraw = () => { cancelAnimationFrame(vRaf.current); vRaf.current = requestAnimationFrame(draw) }

  // ---------- sentuhan: geser & cubit ----------
  const toFull = (e) => {
    const b = vCanvas.current.getBoundingClientRect()
    return { x: ((e.clientX - b.left) / b.width) * W, y: ((e.clientY - b.top) / b.height) * H }
  }
  const hit = (p) => vRects.current.findIndex((r) => p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h)
  const clampSlot = (i) => {
    const v = vSlots.current[i]
    const r = vRects.current[i]
    if (!v || !r) return
    v.nZoom = Math.min(4, Math.max(1, v.nZoom))
    const vv = slotView(r, { ...v, nX: 0.5, nY: 0.5 })
    const hx = r.w / 2 / vv.w
    const hy = r.h / 2 / vv.h
    v.nX = Math.min(1 - hx, Math.max(hx, v.nX))
    v.nY = Math.min(1 - hy, Math.max(hy, v.nY))
  }
  const onDown = (e) => {
    const p = toFull(e)
    const t = vTouch.current
    if (t.aPts.size === 0) {
      const i = hit(p)
      if (i < 0) return
      t.i = i
      t.p0 = p
      t.bMoved = false
      if (i !== iSel) setSel(i)
    }
    e.currentTarget.setPointerCapture?.(e.pointerId)
    t.aPts.set(e.pointerId, p)
    t.nDist = 0
  }
  const onMove = (e) => {
    const t = vTouch.current
    if (!t.aPts.has(e.pointerId)) return
    const v = vSlots.current[t.i]
    const p = toFull(e)
    const prev = t.aPts.get(e.pointerId)
    t.aPts.set(e.pointerId, p)
    if (Math.hypot(p.x - t.p0.x, p.y - t.p0.y) > W * 0.01) t.bMoved = true
    if (!v) return
    const vv = slotView(vRects.current[t.i], v)
    if (t.aPts.size >= 2) {
      const [a, b] = [...t.aPts.values()]
      const d = Math.hypot(a.x - b.x, a.y - b.y)
      if (t.nDist) v.nZoom *= d / t.nDist
      t.nDist = d
    } else {
      v.nX -= (p.x - prev.x) / vv.w
      v.nY -= (p.y - prev.y) / vv.h
    }
    clampSlot(t.i)
    redraw()
  }
  const onUp = (e) => {
    const t = vTouch.current
    t.aPts.delete(e.pointerId)
    t.nDist = 0
    if (t.aPts.size === 0) {
      setTick((x) => x + 1)
      if (e.type === 'pointerup' && !t.bMoved && !vSlots.current[t.i] && !sBusy) vGal.current?.click()   // ketuk kotak kosong
    }
  }

  // ---------- isi kotak ----------
  const fill = async (aFiles) => {
    const aList = [...aFiles]
    if (!aList.length) return
    setBusy('Membaca foto…')
    try {
      const aTarget = [iSel, ...[0, 1, 2].filter((i) => i < n && i !== iSel && !vSlots.current[i])]
      for (let k = 0; k < aList.length && k < aTarget.length; k += 1) {
        const v = await loadSlot(aList[k])
        freeSlot(vSlots.current[aTarget[k]])
        vSlots.current[aTarget[k]] = v
      }
      const iNext = [0, 1, 2].find((i) => i < n && !vSlots.current[i])
      if (iNext !== undefined) setSel(iNext)
    } catch (e) {
      window.alert(e.message || 'Foto tidak bisa dibaca')
    } finally {
      setBusy('')
      setTick((x) => x + 1)
    }
  }
  const remove = () => { freeSlot(vSlots.current[iSel]); vSlots.current[iSel] = null; setTick((x) => x + 1) }
  const setCount = (k) => { setN(k); if (iSel >= k) setSel(0) }
  const setZoom = (z) => { const v = vSlots.current[iSel]; if (!v) return; v.nZoom = z; clampSlot(iSel); setTick((x) => x + 1) }

  const aUsed = vSlots.current.slice(0, n)
  const bReady = vAssets && aUsed.every(Boolean)
  const vCur = vSlots.current[iSel]
  const upload = async () => {
    setBusy('Menyusun foto…')
    try {
      const vFile = await exportFrame({ sTpl, bLand, n, aSlots: aUsed, vText, vAssets })
      onDone(vFile)
    } catch (e) {
      window.alert(e.message || 'Gagal membuat foto')
      setBusy('')
    }
  }

  return (
    <div ref={vRoot} className="fixed inset-0 z-[60] overflow-y-auto overscroll-contain bg-slate-950/95 px-4 pb-8 pt-4 text-white backdrop-blur-sm">
      <div className="mx-auto max-w-md">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-display text-xl font-bold">Foto Berbingkai</h2>
          <button onClick={onClose} aria-label="Tutup" className="grid h-9 w-9 place-items-center rounded-full border border-white/25 bg-white/10"><X size={17} /></button>
        </div>
        <div className="flex flex-wrap gap-2">{aTEMPLATES.map(([k, s]) => <Chip key={k} bOn={sTpl === k} onClick={() => setTpl(k)}>{s}</Chip>)}</div>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <Chip bOn={!bLand} onClick={() => setLand(false)}>Portrait</Chip>
          <Chip bOn={bLand} onClick={() => setLand(true)}>Landscape</Chip>
          <span className="mx-1 h-5 w-px bg-white/20" />
          {[1, 2, 3].map((k) => <Chip key={k} bOn={n === k} onClick={() => setCount(k)}>{k} foto</Chip>)}
        </div>

        <div ref={vWrap} className="mt-4 flex justify-center">
          {sErr ? <p className="py-16 text-center text-sm text-amber-300">{sErr}</p>
            : !vAssets ? <p className="flex items-center gap-2 py-16 text-sm text-slate-300"><Loader2 size={16} className="animate-spin" />Memuat template…</p>
              : <canvas ref={vCanvas} onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}
                style={{ width: nCss, height: (nCss * H) / W, touchAction: aUsed.some(Boolean) ? 'none' : 'pan-y' }} className="rounded-md shadow-2xl shadow-black/50" />}
        </div>
        <p className="mt-2 text-center text-[11px] text-slate-400">Ketuk kotak kosong untuk menambah foto. Geser foto untuk atur posisi, cubit dua jari untuk zoom.</p>

        {vAssets && (
          <div className="mt-3 rounded-2xl border border-white/15 bg-white/5 p-3">
            <p className="mb-2 text-xs text-slate-300">{n > 1 ? `Kotak ${iSel + 1}` : 'Foto'}{vCur ? '' : ' · belum diisi'}</p>
            {vCur && (
              <label className="mb-3 flex items-center gap-3 text-xs text-slate-300">Zoom
                <input type="range" min="1" max="4" step="0.01" value={vCur.nZoom} onChange={(e) => setZoom(+e.target.value)} className="flex-1 accent-sky-400" />
              </label>
            )}
            <div className="grid grid-cols-3 gap-2">
              <button disabled={!!sBusy} onClick={() => vCam.current?.click()} className="flex items-center justify-center gap-1.5 rounded-xl bg-sky-500 py-2.5 text-xs font-semibold disabled:opacity-40"><Camera size={15} />Kamera</button>
              <button disabled={!!sBusy} onClick={() => vGal.current?.click()} className="flex items-center justify-center gap-1.5 rounded-xl border border-white/20 bg-white/10 py-2.5 text-xs font-semibold disabled:opacity-40"><ImagePlus size={15} />Galeri</button>
              <button disabled={!vCur || !!sBusy} onClick={remove} className="flex items-center justify-center gap-1.5 rounded-xl border border-white/20 bg-white/10 py-2.5 text-xs font-semibold disabled:opacity-40"><Trash2 size={15} />Hapus</button>
            </div>
          </div>
        )}
        <input ref={vCam} type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => { fill(e.target.files); e.target.value = '' }} />
        <input ref={vGal} type="file" accept="image/*" multiple className="hidden" onChange={(e) => { fill(e.target.files); e.target.value = '' }} />

        <button disabled={!bReady || !!sBusy} onClick={upload} className="mt-4 flex w-full items-center justify-center gap-2 rounded-2xl bg-sky-500 py-3.5 text-sm font-semibold shadow-lg shadow-sky-500/25 disabled:opacity-40">
          {sBusy ? <><Loader2 size={17} className="animate-spin" />{sBusy}</> : <><Upload size={17} />Unggah ke Album</>}
        </button>
        {!bReady && vAssets && <p className="mt-2 text-center text-[11px] text-amber-300">Isi semua kotak foto dulu ({aUsed.filter(Boolean).length}/{n}).</p>}
      </div>
    </div>
  )
}
