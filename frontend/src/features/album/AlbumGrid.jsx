// =========================
// GRID ALBUM TAMU + LIGHTBOX (halaman publik /album)
// Thumbnail kecil (hemat kuota); foto besar hanya dimuat saat diketuk; tombol unduh = file asli
// =========================
import { useEffect, useState } from 'react'
import { ChevronLeft, ChevronRight, Download, Trash2, X } from 'lucide-react'
import { original, thumb } from './albumUpload.js'

// fnCanDelete(p): foto milik HP ini (bisa dihapus tamu sendiri)
export default function AlbumGrid({ aPhotos, bMore, bLoading, onMore, fnCanDelete = () => false, onDelete }) {
  const [nLb, setLb] = useState(null)
  const n = aPhotos.length
  useEffect(() => {
    if (nLb === null) return undefined
    const fn = (e) => {
      if (e.key === 'Escape') setLb(null)
      if (e.key === 'ArrowRight') setLb((i) => (i + 1) % n)
      if (e.key === 'ArrowLeft') setLb((i) => (i - 1 + n) % n)
    }
    window.addEventListener('keydown', fn)
    return () => window.removeEventListener('keydown', fn)
  }, [nLb, n])

  if (!n) return <p className="py-10 text-center text-sm text-slate-400">{bLoading ? 'Memuat foto…' : 'Belum ada foto di folder ini. Jadilah yang pertama!'}</p>
  const p = nLb !== null ? aPhotos[nLb] : null
  return (
    <>
      <div className="grid grid-cols-3 gap-1">
        {aPhotos.map((x, i) => (
          <button key={x.PhotoId} onClick={() => setLb(i)} className="aspect-square overflow-hidden rounded-md bg-slate-800" aria-label={`Buka foto ${i + 1}`}>
            <img src={thumb(x.Url)} alt="" loading="lazy" decoding="async" className="h-full w-full object-cover" />
          </button>
        ))}
      </div>
      {bMore && (
        <button onClick={onMore} disabled={bLoading} className="mx-auto mt-4 block rounded-full border border-white/25 bg-white/10 px-5 py-2 text-xs font-semibold text-white hover:bg-white/20 disabled:opacity-50">
          {bLoading ? 'Memuat…' : 'Muat lebih banyak'}
        </button>
      )}
      {p && (
        <div className="fixed inset-0 z-50 flex flex-col bg-slate-950/95" onClick={() => setLb(null)}>
          <div className="flex items-center justify-between px-4 pt-[max(1rem,env(safe-area-inset-top))] text-xs text-slate-300" onClick={(e) => e.stopPropagation()}>
            <span>{p.Name ? `${p.Name} · ` : ''}{nLb + 1}/{n}</span>
            <button onClick={() => setLb(null)} aria-label="Tutup" className="grid h-9 w-9 place-items-center rounded-full bg-white/10 text-white"><X size={18} /></button>
          </div>
          <div className="flex min-h-0 flex-1 items-center justify-center p-3">
            <img src={thumb(p.Url, 1600)} alt="" onClick={(e) => e.stopPropagation()} className="max-h-full max-w-full rounded-lg object-contain" />
          </div>
          <div className="flex items-center justify-center gap-3 pb-[max(1.25rem,env(safe-area-inset-bottom))]" onClick={(e) => e.stopPropagation()}>
            <button onClick={() => setLb((nLb - 1 + n) % n)} aria-label="Sebelumnya" className="grid h-10 w-10 place-items-center rounded-full bg-white/15 text-white"><ChevronLeft size={18} /></button>
            <a href={original(p.Url)} className="inline-flex items-center gap-2 rounded-full bg-sky-500 px-4 py-2.5 text-xs font-semibold text-white"><Download size={15} />Unduh</a>
            {fnCanDelete(p) && <button onClick={() => { setLb(null); onDelete(p) }} aria-label="Hapus foto saya" title="Hapus foto saya" className="grid h-10 w-10 place-items-center rounded-full bg-white/15 text-white hover:bg-red-500/80"><Trash2 size={16} /></button>}
            <button onClick={() => setLb((nLb + 1) % n)} aria-label="Berikutnya" className="grid h-10 w-10 place-items-center rounded-full bg-white/15 text-white"><ChevronRight size={18} /></button>
          </div>
        </div>
      )}
    </>
  )
}
