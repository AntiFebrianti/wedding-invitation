// =========================
// LIGHTBOX FOTO ALBUM (tamu & admin): sebelumnya / berikutnya / tutup, tombol keyboard (← → Esc), geser di HP
// renderActions(p): tombol tambahan di bawah (tamu: Unduh / Hapus milik sendiri; admin: Sembunyikan / Unduh / Hapus)
// Foto besar dimuat 1600 px (hemat kuota), bukan file asli.
// =========================
import { useEffect, useRef } from 'react'
import { ChevronLeft, ChevronRight, X } from 'lucide-react'
import { thumb } from './albumUpload.js'

export default function AlbumLightbox({ aPhotos, nIndex, onIndex, onClose, sCaption = '', renderActions }) {
  const n = aPhotos.length
  const vTouch = useRef(null)
  const go = (d) => onIndex((nIndex + d + n) % n)
  useEffect(() => {
    const fn = (e) => {
      if (e.key === 'Escape') onClose()
      if (e.key === 'ArrowRight') onIndex((i) => (i + 1) % n)
      if (e.key === 'ArrowLeft') onIndex((i) => (i - 1 + n) % n)
    }
    window.addEventListener('keydown', fn)
    return () => window.removeEventListener('keydown', fn)
  }, [n, onClose, onIndex])
  const p = aPhotos[nIndex]
  if (!p) return null
  const sBtn = 'grid h-10 w-10 place-items-center rounded-full bg-white/15 text-white hover:bg-white/25'
  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-slate-950/95" onClick={onClose}
      onTouchStart={(e) => { vTouch.current = e.touches[0].clientX }}
      onTouchEnd={(e) => {
        const d = e.changedTouches[0].clientX - (vTouch.current ?? e.changedTouches[0].clientX)
        if (Math.abs(d) > 50 && n > 1) go(d < 0 ? 1 : -1)
        vTouch.current = null
      }}>
      <div className="flex items-center justify-between gap-3 px-4 pt-[max(1rem,env(safe-area-inset-top))] text-xs text-slate-300" onClick={(e) => e.stopPropagation()}>
        <span className="truncate">{sCaption || (p.Name ? `${p.Name} · ` : '')}{nIndex + 1}/{n}</span>
        <button onClick={onClose} aria-label="Tutup" title="Tutup (Esc)" className={sBtn}><X size={18} /></button>
      </div>
      <div className="relative flex min-h-0 flex-1 items-center justify-center p-3">
        <img key={p.PhotoId} src={thumb(p.Url, 1600)} alt="" onClick={(e) => e.stopPropagation()} className="max-h-full max-w-full rounded-lg object-contain" />
        {n > 1 && (
          <>
            <button onClick={(e) => { e.stopPropagation(); go(-1) }} aria-label="Sebelumnya" className={`${sBtn} absolute left-3 top-1/2 -translate-y-1/2 max-sm:hidden`}><ChevronLeft size={20} /></button>
            <button onClick={(e) => { e.stopPropagation(); go(1) }} aria-label="Berikutnya" className={`${sBtn} absolute right-3 top-1/2 -translate-y-1/2 max-sm:hidden`}><ChevronRight size={20} /></button>
          </>
        )}
      </div>
      <div className="flex items-center justify-center gap-3 pb-[max(1.25rem,env(safe-area-inset-bottom))]" onClick={(e) => e.stopPropagation()}>
        {n > 1 && <button onClick={() => go(-1)} aria-label="Sebelumnya" className={`${sBtn} sm:hidden`}><ChevronLeft size={18} /></button>}
        {renderActions?.(p)}
        {n > 1 && <button onClick={() => go(1)} aria-label="Berikutnya" className={`${sBtn} sm:hidden`}><ChevronRight size={18} /></button>}
      </div>
    </div>
  )
}
