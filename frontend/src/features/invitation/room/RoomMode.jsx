// =========================
// MODE INTERAKTIF: ruangan Betawi memenuhi layar (tanpa bingkai HP & tombol layar penuh)
// - Gambar 9:16 utuh di tengah (tidak terpotong); sisa layar diisi warna senada tema + pola samar.
// - Gambar, posisi benda & kotak ketuk mengikuti tema (roomSets.js).
// - Benda bercahaya bisa diketuk -> onPick(id); isinya dibuka InvitationPage di dalam bingkai HP.
// - Saat jendela isi / album terbuka (bDim) semua animasi ruangan dijeda: HP tidak menggambar ulang ruangan di balik jendela
// - Ukuran panggung dihitung dengan JS (bukan aspect-ratio CSS) agar aman di Safari lama.
// =========================
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { LayoutList, Music, PenLine, Sparkles, VolumeX } from 'lucide-react'
import { dateText } from '../../../shared/format.js'
import { useInv } from '../motion.jsx'
import { aROOM_ITEMS, hasGift } from './roomItems.jsx'
import { roomSet } from './roomSets.js'
import RoomSprites from './RoomSprites.jsx'

const nRATIO = 9 / 16

function useStage(vRef) {
  const [vSize, setSize] = useState({ w: 0, h: 0 })
  useLayoutEffect(() => {
    const fit = () => {
      const vEl = vRef.current
      if (!vEl) return
      const w = Math.min(vEl.clientWidth, vEl.clientHeight * nRATIO)
      setSize({ w, h: w / nRATIO })
    }
    fit()
    window.addEventListener('resize', fit)
    return () => window.removeEventListener('resize', fit)
  }, [vRef])
  return vSize
}

export default function RoomMode({ onPick, onClassic, bDim, vMusic }) {
  const { vInv } = useInv()
  const { Couples: c, Config: vCfg, Wishes: aWishes } = vInv
  const vWrap = useRef(null)
  const { w, h } = useStage(vWrap)
  const [nWish, setWish] = useState(0)
  const [bHint, setHint] = useState(true)
  const vSet = roomSet(vCfg.Theme)
  const aItems = aROOM_ITEMS.filter((v) => v.sId !== 'gift' || hasGift(vInv))
    .map((v) => ({ ...v, aBox: vSet.vBoxes[v.sId]?.[0] || v.aBox, aLbl: vSet.vBoxes[v.sId]?.[1] || v.aLbl }))
  const vWishNow = aWishes[nWish % Math.max(1, aWishes.length)]
  const bWide = vWrap.current ? vWrap.current.clientWidth > w + 2 : false   // laptop: ada sisa kiri-kanan

  useEffect(() => {
    if (aWishes.length < 2) return undefined
    const t = setInterval(() => setWish((n) => (n + 1) % aWishes.length), 4500)
    return () => clearInterval(t)
  }, [aWishes.length])
  useEffect(() => {
    const t = setTimeout(() => setHint(false), 7000)
    return () => clearTimeout(t)
  }, [])
  const pick = (sId) => { setHint(false); onPick(sId) }

  return (
    <div ref={vWrap} className={`room-bg absolute inset-0 z-[15] flex items-center justify-center overflow-hidden ${bDim ? 'room-paused' : ''}`} onClick={bDim ? () => onPick(null) : undefined}>
      <div className="relative shrink-0" style={{ width: w, height: h, fontSize: Math.max(9, w / 36) }} aria-hidden={bDim || undefined}>
        {/* tepi gambar memudar ke latar: atas-bawah selalu, kiri-kanan bila layar lebar */}
        <div className={`absolute inset-0 ${bWide ? 'room-fade-x' : ''}`}>
          <img src={vSet.sBase} alt="Ruangan pengantin Betawi" className="room-fade-y absolute inset-0 h-full w-full select-none" draggable="false" />
        </div>
        <RoomSprites vSet={vSet} />

        {/* judul (bagian atas gambar polos) */}
        <div className="pointer-events-none absolute inset-x-0 top-[6.5%] text-center">
          <p className="room-title font-display text-[2.6em] font-bold leading-none">{c.BRIDE.NickName} <span className="font-amp font-normal italic">&amp;</span> {c.GROOM.NickName}</p>
          <p className="room-date mt-[0.5em] text-[1.05em] font-semibold uppercase tracking-[0.18em] text-white/90">{dateText(vCfg.EventDate)}</p>
        </div>

        {/* benda bercahaya */}
        {aItems.map((v, i) => (
          <button key={v.sId} onClick={(e) => { e.stopPropagation(); pick(v.sId) }} aria-label={v.sLabel} tabIndex={bDim ? -1 : 0}
            className="room-hot absolute rounded-[1em]" style={{ left: `${v.aBox[0]}%`, top: `${v.aBox[1]}%`, width: `${v.aBox[2]}%`, height: `${v.aBox[3]}%` }}>
            <span className="room-ring absolute inset-0 rounded-[1em]" style={{ animationDelay: `${i * 0.3}s` }} />
          </button>
        ))}
        {aItems.map((v) => (
          <button key={v.sId + '-l'} onClick={(e) => { e.stopPropagation(); pick(v.sId) }} tabIndex={-1} aria-hidden="true"
            className="room-label absolute -translate-x-1/2 -translate-y-1/2 whitespace-nowrap rounded-full border-[0.12em] border-amber-300/90 bg-[#0d2f66]/95 px-[0.9em] py-[0.3em] text-[1.15em] font-bold text-white shadow-lg"
            style={{ left: `${v.aLbl[0]}%`, top: `${v.aLbl[1]}%` }}>
            {v.sLabel}
          </button>
        ))}

        {/* bawah (ditambatkan ke dasar gambar, tumbuh ke atas): petunjuk, ucapan bergantian, tombol tulis ucapan */}
        <div className="absolute inset-x-[8%] bottom-[3%] flex flex-col items-center gap-[0.6em]">
          {bHint && (
            <div className="pointer-events-none flex items-center gap-[0.4em] whitespace-nowrap rounded-full border border-sky-200/60 bg-sky-400/90 px-[1em] py-[0.35em] text-[1.05em] font-semibold text-slate-950 shadow-lg">
              <Sparkles size="1.1em" />Ketuk benda yang bercahaya
            </div>
          )}
          {vWishNow && (
            <button key={vWishNow.WishId + '-' + nWish} onClick={(e) => { e.stopPropagation(); pick('rsvp') }} className="room-wish w-full rounded-[1em] border border-sky-300/30 bg-[#0b2a5b]/85 px-[1em] py-[0.5em] text-left shadow-lg">
              <span className="block truncate text-[0.95em] font-bold text-sky-300">{vWishNow.Name}</span>
              <span className="line-clamp-1 break-words text-[1.05em] leading-snug text-slate-100">{vWishNow.Text}</span>
            </button>
          )}
          <button onClick={(e) => { e.stopPropagation(); pick('rsvp') }} className="flex items-center gap-[0.4em] rounded-full border-[0.12em] border-amber-300/90 bg-blue-600 px-[1.2em] py-[0.45em] text-[1.1em] font-semibold shadow-lg hover:bg-blue-500">
            <PenLine size="1.1em" />{aWishes.length ? 'Tulis ucapan & RSVP' : 'Jadilah yang pertama memberi ucapan'}
          </button>
        </div>
      </div>

      {/* tombol layar (di luar gambar agar selalu di pojok layar) */}
      <button onClick={(e) => { e.stopPropagation(); onClassic() }} className="absolute left-3 top-[max(.75rem,env(safe-area-inset-top))] z-10 flex items-center gap-1 rounded-full border border-white/25 bg-slate-950/60 px-3 py-1.5 text-[11px] font-semibold text-white shadow backdrop-blur hover:bg-blue-600" title="Lihat undangan versi biasa">
        <LayoutList size={13} />Versi biasa
      </button>
      {vMusic.bHas && (
        <button onClick={(e) => { e.stopPropagation(); vMusic.onToggle() }} aria-label={vMusic.bPlay ? 'Jeda musik' : 'Putar musik'} className={`absolute right-3 top-[max(.75rem,env(safe-area-inset-top))] z-10 grid h-9 w-9 place-items-center rounded-full border border-white/25 text-white shadow-lg backdrop-blur ${vMusic.bPlay ? 'spin-disc bg-blue-600' : 'bg-slate-950/60'}`}>
          {vMusic.bPlay ? <Music size={15} /> : <VolumeX size={15} />}
        </button>
      )}
      {bDim && <div className="absolute inset-0 bg-slate-950/60 backdrop-blur-[2px]" />}
    </div>
  )
}
