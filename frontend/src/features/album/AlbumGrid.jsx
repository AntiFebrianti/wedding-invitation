// =========================
// GRID ALBUM TAMU (halaman publik /album) + lightbox bersama (AlbumLightbox)
// Thumbnail kecil (hemat kuota); foto besar hanya dimuat saat diketuk; tombol unduh = file asli
// =========================
import { useState } from 'react'
import { Download, Trash2 } from 'lucide-react'
import AlbumLightbox from './AlbumLightbox.jsx'
import { original, thumb } from './albumUpload.js'

// fnCanDelete(p): foto milik HP ini (bisa dihapus tamu sendiri)
export default function AlbumGrid({ aPhotos, bMore, bLoading, onMore, fnCanDelete = () => false, onDelete }) {
  const [nLb, setLb] = useState(null)
  const n = aPhotos.length
  if (!n) return <p className="py-10 text-center text-sm text-slate-400">{bLoading ? 'Memuat foto…' : 'Belum ada foto di folder ini. Jadilah yang pertama!'}</p>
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
      {nLb !== null && (
        <AlbumLightbox aPhotos={aPhotos} nIndex={nLb} onIndex={setLb} onClose={() => setLb(null)}
          renderActions={(p) => (
            <>
              <a href={original(p.Url)} className="inline-flex items-center gap-2 rounded-full bg-sky-500 px-4 py-2.5 text-xs font-semibold text-white"><Download size={15} />Unduh</a>
              {fnCanDelete(p) && <button onClick={() => { setLb(null); onDelete(p) }} aria-label="Hapus foto saya" title="Hapus foto saya" className="grid h-10 w-10 place-items-center rounded-full bg-white/15 text-white hover:bg-red-500/80"><Trash2 size={16} /></button>}
            </>
          )} />
      )}
    </>
  )
}
