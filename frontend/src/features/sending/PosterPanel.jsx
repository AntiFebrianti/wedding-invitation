// =========================
// PANEL POSTER DI KIRIM WHATSAPP (tahap 2)
// Poster tamu yang sedang di antrean langsung dibuat di latar belakang, sehingga saat tombol hijau ditekan
// gambarnya sudah siap (menu Bagikan HP & clipboard laptop harus dipanggil cepat setelah klik).
// Bahasa poster per tamu, sama dengan poster cetak (diubah di sini = ikut berubah di Undangan Cetak).
// =========================
import { useEffect, useState } from 'react'
import { ImageIcon } from 'lucide-react'
import { Segmented } from '../../shared/ui.jsx'

export default function PosterPanel({ vContent, vGuest, sType, onReady, onLang, bBusy }) {
  const [sUrl, setUrl] = useState('')
  const [sErr, setErr] = useState('')
  const sLang = vGuest.PosterLang || 'EN'

  useEffect(() => {
    let bAlive = true
    let sObj = ''
    setUrl('')
    setErr('')
    onReady(null)
    Promise.all([import('../print/posterShare.js'), import('../print/posterAssets.js')])
      .then(([mShare, mAssets]) => mShare.posterBlob(vContent, vGuest, sLang, mAssets.readVipStamp(), sType))
      .then((vBlob) => {
        if (!bAlive) return
        sObj = URL.createObjectURL(vBlob)
        setUrl(sObj)
        onReady({ iId: vGuest.GuestId, sLang, vBlob })
      })
      .catch((e) => { if (bAlive) setErr(e.message || 'Poster gagal dibuat') })
    return () => {
      bAlive = false
      if (sObj) URL.revokeObjectURL(sObj)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- dibuat ulang hanya bila tamu/nama/bahasa/konten berubah
  }, [vGuest.GuestId, vGuest.FullName, vGuest.Vip, sLang, vContent, sType])

  return (
    <div className="mb-4 rounded-2xl border border-slate-200 p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="flex items-center gap-1.5 text-xs font-semibold text-slate-700"><ImageIcon size={14} />Poster yang ikut terkirim</p>
        <div className="w-56 max-w-full">
          <Segmented aOptions={[['EN', 'Inggris'], ['ID', 'Indonesia']]} sValue={sLang} onChange={(s) => !bBusy && s !== sLang && onLang(vGuest, s)} />
        </div>
      </div>
      <div className="mt-3 grid place-items-center rounded-xl bg-slate-100 p-2">
        {sUrl ? <img src={sUrl} alt="Poster untuk tamu ini" className="max-h-80 rounded-lg shadow" />
          : <p className="py-16 text-xs text-slate-400">{sErr || 'Menyiapkan poster…'}</p>}
      </div>
      <p className="mt-2 text-[11px] text-slate-400">Pesan & undangan online tetap bahasa Indonesia; bahasa di sini hanya untuk gambar poster.</p>
    </div>
  )
}
