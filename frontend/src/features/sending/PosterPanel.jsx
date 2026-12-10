// =========================
// PANEL POSTER DI KIRIM WHATSAPP (tahap 2)
// Poster tamu yang sedang di antrean langsung dibuat di latar belakang, sehingga saat tombol hijau ditekan
// gambarnya sudah siap (menu Bagikan HP & clipboard laptop harus dipanggil cepat setelah klik).
// Bahasa: tamu yang ikut dicetak memakai bahasa posternya; tamu lain selalu bahasa Inggris (tanpa pengaturan tambahan).
// =========================
import { useEffect, useState } from 'react'
import { ImageIcon } from 'lucide-react'

export default function PosterPanel({ vContent, vGuest, sType, onReady }) {
  const [sUrl, setUrl] = useState('')
  const [sErr, setErr] = useState('')
  const sLang = vGuest.Print ? vGuest.PosterLang || 'EN' : 'EN'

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
        <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-slate-600">{sLang === 'ID' ? 'Indonesia' : 'Inggris'}</span>
      </div>
      <div className="mt-3 grid place-items-center rounded-xl bg-slate-100 p-2">
        {sUrl ? <img src={sUrl} alt="Poster untuk tamu ini" className="max-h-80 rounded-lg shadow" />
          : <p className="py-16 text-xs text-slate-400">{sErr || 'Menyiapkan poster…'}</p>}
      </div>
      <p className="mt-2 text-[11px] text-slate-400">Tamu yang tidak dicetak selalu bahasa Inggris. Tamu cetak mengikuti bahasa posternya (ubah di Tamu & Kontak).</p>
    </div>
  )
}
