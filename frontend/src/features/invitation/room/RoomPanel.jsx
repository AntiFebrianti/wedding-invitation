// =========================
// ISI BENDA DI DALAM BINGKAI HP (Mode Interaktif): bilah judul biru berhias gigi balang + bagian undangan
// Tampil hanya saat tamu mengetuk sebuah benda; tombol X / Esc kembali ke ruangan.
// =========================
import { useEffect } from 'react'
import { X } from 'lucide-react'
import { aROOM_ITEMS, RoomContent } from './roomItems.jsx'

export default function RoomPanel({ sId, onClose }) {
  const vItem = aROOM_ITEMS.find((v) => v.sId === sId)
  useEffect(() => {
    const fn = (e) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', fn)
    return () => document.removeEventListener('keydown', fn)
  }, [onClose])
  if (!vItem) return null
  return (
    <div className="room-win min-h-full">
      <div className="sticky top-0 z-20 bg-gradient-to-r from-blue-700 to-sky-500 px-4 pb-4 pt-9">
        <div className="flex items-center justify-between gap-2">
          <p className="font-display text-[18px] font-bold">{vItem.sTitle}</p>
          <button onClick={onClose} aria-label="Kembali ke ruangan" title="Kembali ke ruangan" className="grid h-8 w-8 place-items-center rounded-full bg-white/20 hover:bg-white/35"><X size={16} /></button>
        </div>
        <div className="room-gigi absolute inset-x-0 bottom-0 h-2.5" aria-hidden="true" />
      </div>
      <RoomContent sId={sId} />
    </div>
  )
}
