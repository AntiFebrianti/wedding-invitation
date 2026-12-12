// =========================
// UNDANGAN BAGIAN BAWAH: kisah, galeri (kolase 6/halaman + lightbox), album tamu, RSVP & ucapan, hadits, wedding gift, penutup
// Urutan sesuai keputusan: hadits setelah RSVP, sebelum gift.
// =========================
import { lazy, Suspense, useRef, useState } from 'react'
import { Camera, ChevronLeft, ChevronRight, FolderOpen } from 'lucide-react'
import { safeHref } from '../../shared/format.js'
import { driveWindow, sDRIVE_NOTE } from '../album/albumDates.js'
import { cdn } from '../../shared/media.js'
import { PagerBar, usePaged } from '../../shared/Paged.jsx'
import { MonogramMark } from '../../shared/ui.jsx'
import { Eye, H2 } from './InvitationTop.jsx'
import { BlurImg, InFrame, Reveal, useInv } from './motion.jsx'
import { Gifts, Head, Rsvp } from './RsvpGift.jsx'

// Album tamu dimuat hanya saat dibuka (kode unggah tidak memperberat undangan)
const AlbumView = lazy(() => import('../album/AlbumPage.jsx').then((m) => ({ default: m.AlbumView })))

// Pola kolase per 6 foto: 1 besar melebar, 1 tinggi, 2 kecil, 2 tinggi
const aBENTO = ['col-span-2 row-span-2', 'row-span-2', '', '', 'row-span-2', 'row-span-2']

export function Stories() {
  const { vInv } = useInv()
  if (!vInv.Stories.length) return null
  return (
    <section data-bg="0" className="g-sec-l px-5 py-8">
      <Reveal><Eye>Our Journey</Eye><H2 className="mb-4">Kisah Singkat Kami</H2></Reveal>
      <div className="space-y-4 border-l-2 border-sky-400/70 pl-3.5">
        {vInv.Stories.map((x, i) => (
          <Reveal key={x.StoryId} nDelay={i * 120} nY={16}><div>
            <span className="text-[11px] font-bold text-sky-300">{[x.Year, x.Title].filter(Boolean).join(' · ')}</span>
            <p className="mt-0.5 text-[13px] leading-relaxed text-slate-200">{x.Desc}</p>
          </div></Reveal>
        ))}
      </div>
    </section>
  )
}

export function Gallery() {
  const { vInv } = useInv()
  const aPhotos = vInv.Photos
  const vRef = useRef(null)
  const [nLb, setLb] = useState(null)
  const p = usePaged(aPhotos, 6)
  const n = aPhotos.length
  if (!n) return null
  const keep = () => setTimeout(() => vRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 30)
  return (
    <section id="sec-gallery" ref={vRef} data-bg="1" className="g-sec px-5 py-8">
      <Head sEye="Our Moments" sTitle="Galeri Kami" sSub={`${n} foto · ketuk untuk memperbesar`} />
      <div className="grid grid-flow-dense auto-rows-[96px] grid-cols-2 gap-1.5">
        {p.aPage.map((x, i) => (
          <button key={x.PhotoId} onClick={() => setLb(p.nOffset + i)} className={`text-left ${aBENTO[i % 6]}`} aria-label={`Buka foto ${x.Caption || p.nOffset + i + 1}`}>
            <Reveal nScale={0.94} nDelay={(i % 6) * 80} className="h-full">
              <div className="h-full overflow-hidden rounded-xl border border-white/20 bg-slate-800 shadow-sm"><BlurImg src={cdn(x.Url, 600)} alt={x.Caption} className="h-full w-full object-cover transition duration-500 hover:scale-[1.04] hover:opacity-90" /></div>
            </Reveal>
          </button>
        ))}
      </div>
      <PagerBar p={p} onChange={keep} bDark />
      {nLb !== null && (
        <InFrame>
          <div className="absolute inset-0 z-[70] flex flex-col items-center justify-center bg-slate-950/90 p-4 backdrop-blur-md" onClick={() => setLb(null)}>
            <img src={cdn(aPhotos[nLb].Url, 1200)} alt={aPhotos[nLb].Caption} onClick={(e) => e.stopPropagation()} className="max-h-[65%] w-full rounded-2xl border border-white/20 object-contain shadow-2xl" />
            <p className="mt-3 text-center text-xs text-slate-200">{aPhotos[nLb].Caption ? `${aPhotos[nLb].Caption} · ` : ''}{nLb + 1}/{n}</p>
            <div className="mt-3 flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
              <button onClick={() => setLb((nLb - 1 + n) % n)} aria-label="Sebelumnya" className="grid h-9 w-9 place-items-center rounded-full bg-white/15 text-white hover:bg-white/25"><ChevronLeft size={16} /></button>
              <button onClick={() => setLb(null)} className="rounded-full bg-white/15 px-4 py-1.5 text-xs font-semibold text-white hover:bg-white/25">Tutup</button>
              <button onClick={() => setLb((nLb + 1) % n)} aria-label="Berikutnya" className="grid h-9 w-9 place-items-center rounded-full bg-white/15 text-white hover:bg-white/25"><ChevronRight size={16} /></button>
            </div>
          </div>
        </InFrame>
      )}
    </section>
  )
}

export function Hadith() {
  const { vInv } = useInv()
  const h = vInv.Hadith
  if (!h) return null
  return (
    <section data-bg="2" className="g-sec px-5 py-8 text-center">
      <Reveal>
        <Eye className="mb-3">Hadits</Eye>
        {h.Arab && <p lang="ar" dir="rtl" className="font-arab text-[22px] leading-[2.1] text-white">{h.Arab}</p>}
        <p className="mt-3 text-[13px] italic leading-relaxed text-slate-100/90">“{h.Arti}”</p>
        <p className="mt-2 text-[11px] font-bold tracking-wide text-sky-300">({h.Ref})</p>
      </Reveal>
    </section>
  )
}

// ALBUM FOTO TAMU: dibuka di dalam bingkai HP (tombol X untuk menutup), folder otomatis sesuai kategori tamu.
// Link Google Drive hanya untuk folder kelompok tamu ini (Guest.AlbumDriveUrl).
export function AlbumSec() {
  const { vInv, sToken } = useInv()
  const [bOpen, setOpen] = useState(false)
  const { Config: c, Guest: g } = vInv
  const sDriveUrl = safeHref(g.AlbumDriveUrl)
  const vWin = driveWindow(c.EventDate)
  const sDrive = vWin?.bOpen ? sDriveUrl : ''   // tombol Drive hanya H+1 s/d H+30 (tanggal acara wajib diisi)
  if (!c.AlbumUpload && !c.AlbumView && !sDrive) return null
  return (
    <section data-bg="1" className="g-sec px-5 py-8 text-center">
      <Head sEye="Shared Album" sTitle="Album Foto Tamu" sSub={c.AlbumUpload ? 'Abadikan momen dari sudut pandangmu dan bagikan langsung ke album kami.' : 'Lihat foto-foto acara dari para tamu.'} />
      <Reveal>
        <div className="flex flex-col items-center gap-2.5">
          {(c.AlbumUpload || c.AlbumView) && (
            <button onClick={() => setOpen(true)} className="inline-flex items-center gap-2 rounded-full bg-sky-500 px-5 py-2.5 text-xs font-semibold text-white shadow-lg shadow-sky-500/25 hover:bg-sky-600">
              <Camera size={15} />{c.AlbumUpload ? 'Unggah & lihat foto' : 'Lihat album'}
            </button>
          )}
          {sDrive && (
            <a href={sDrive} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/10 px-4 py-2 text-[11px] font-semibold text-white hover:bg-white/20">
              <FolderOpen size={13} />Google Drive Gallery
            </a>
          )}
          {sDriveUrl && vWin && <p className="max-w-[260px] text-[11px] leading-relaxed text-slate-400">{sDRIVE_NOTE} ({vWin.sRange}).</p>}
        </div>
      </Reveal>
      {bOpen && (
        <InFrame>
          <div className="phone-scr absolute inset-0 z-[70] overflow-y-auto text-left">
            <Suspense fallback={<div className="grid h-full place-items-center bg-[#050a14] text-xs text-slate-400">Memuat album…</div>}>
              <AlbumView sToken={sToken} onClose={() => setOpen(false)} />
            </Suspense>
          </div>
        </InFrame>
      )}
    </section>
  )
}

export default function InvitationBottom() {
  return (
    <>
      <Stories />
      <Gallery />
      <AlbumSec />
      <Rsvp />
      <Hadith />
      <Gifts />
      <Closing />
    </>
  )
}

// PENUTUP (dipakai juga oleh Mode Interaktif)
export function Closing() {
  const { vInv } = useInv()
  const { Couples: c, Config: vCfg, Guest: g } = vInv
  return (
    <>
      {/* PENUTUP: kalimat -> terima kasih -> salam (Muslim) -> tanda tangan nama -> cap logo + hashtag */}
      <footer data-bg="0" className="bg-slate-950/75 px-5 py-10 text-center backdrop-blur-md"><Reveal>
        <p className="mx-auto max-w-xs text-[13px] leading-relaxed text-slate-300">Merupakan suatu kehormatan dan kebahagiaan bagi kami apabila Bapak/Ibu/Saudara/i berkenan hadir dan memberikan doa restu.</p>
        <p className="mx-auto mt-3 max-w-xs text-[13px] leading-relaxed text-slate-300">Atas kehadiran dan doa restunya,<br />kami ucapkan terima kasih.</p>
        {g.Religion === 'MUSLIM' && <p className="mt-3 text-xs text-slate-400">Wassalamu&apos;alaikum Warahmatullahi Wabarakatuh.</p>}
        <p className="mt-6 font-display text-[15px] font-semibold italic text-slate-400">Kami yang berbahagia,</p>
        <h3 className="mt-1 font-display text-[32px] font-bold leading-tight">{c.BRIDE.NickName} <span className="font-amp font-normal italic text-sky-300">&amp;</span> {c.GROOM.NickName}</h3>
        <div className="mx-auto mt-7 h-px w-28 bg-white/15" />
        <div className="mt-4 flex items-center justify-center gap-2">
          <MonogramMark nHeight={26} />
          {vCfg.Hashtag && <span className="text-xs tracking-wide text-slate-400">{vCfg.Hashtag}</span>}
        </div>
      </Reveal></footer>
    </>
  )
}
