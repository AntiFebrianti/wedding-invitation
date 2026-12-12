// =========================
// DAFTAR UNGGAHAN TAMU: thumbnail + status + batal / hapus / coba lagi
// - Menunggu / sedang dikirim -> "Batal" (pengiriman dihentikan)
// - Sudah terkirim            -> "Hapus" (salah pilih foto; selama unggah masih dibuka)
// =========================
import { CheckCircle2, Loader2, RotateCw, Trash2, TriangleAlert, X } from 'lucide-react'

export default function AlbumQueue({ aQueue, bBusy, onCancel, onDelete, onRetry }) {
  if (!aQueue.length) return null
  const nOk = aQueue.filter((x) => x.sStatus === 'ok').length
  return (
    <div className="mt-4 rounded-2xl border border-white/15 bg-white/5 p-3">
      <p className="text-xs text-slate-300">{nOk}/{aQueue.length} terkirim</p>
      {bBusy && <p className="mb-2 mt-0.5 text-[11px] text-slate-400">Foto dikirim di latar belakang. Kamu boleh lanjut memotret, asal halaman ini tidak ditutup.</p>}
      {!bBusy && <div className="mb-2" />}
      <ul className="max-h-72 space-y-2 overflow-y-auto pr-1">
        {aQueue.map((x) => (
          <li key={x.iId} className="flex items-center gap-2.5 text-[12px]">
            <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-lg bg-slate-800">
              {x.sThumb && <img src={x.sThumb} alt="" className="h-full w-full object-cover" />}
              {x.sStatus === 'up' && <div className="absolute inset-x-0 bottom-0 h-1 bg-white/20"><div className="h-full bg-sky-400 transition-all" style={{ width: `${x.nPct}%` }} /></div>}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-slate-200">{x.sStatus === 'err' ? x.sErr : x.sLabel}</p>
              <p className="flex items-center gap-1 text-[11px] text-slate-400">
                {x.sStatus === 'ok' && <><CheckCircle2 size={12} className="text-emerald-400" />Terkirim</>}
                {x.sStatus === 'err' && <><TriangleAlert size={12} className="text-amber-400" />Gagal</>}
                {x.sStatus === 'wait' && <><Loader2 size={12} className="opacity-50" />Menunggu</>}
                {x.sStatus === 'up' && <><Loader2 size={12} className="animate-spin text-sky-300" />{x.nPct ? `Mengirim ${x.nPct}%` : 'Menyiapkan'}</>}
                {x.sStatus === 'del' && <><Loader2 size={12} className="animate-spin" />Menghapus…</>}
              </p>
            </div>
            {(x.sStatus === 'wait' || x.sStatus === 'up') && <button onClick={() => onCancel(x)} className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-1 text-[11px] hover:bg-white/25"><X size={12} />Batal</button>}
            {x.sStatus === 'ok' && x.iPhotoId && <button onClick={() => onDelete(x)} className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-1 text-[11px] hover:bg-red-500/70"><Trash2 size={12} />Hapus</button>}
            {x.sStatus === 'err' && (
              <span className="flex gap-1">
                {x.vFile && <button onClick={() => onRetry(x)} aria-label="Coba lagi" className="grid h-7 w-7 place-items-center rounded-full bg-white/15"><RotateCw size={12} /></button>}
                <button onClick={() => onCancel(x)} aria-label="Buang" className="grid h-7 w-7 place-items-center rounded-full bg-white/15"><X size={12} /></button>
              </span>
            )}
          </li>
        ))}
      </ul>
    </div>
  )
}
