// =========================
// UNDANGAN BAGIAN ATAS: hero, ayat (Muslim) / kutipan (non-Muslim), mempelai (kartu potret), Save the Date, live streaming
// data-bg = indeks foto latar bingkai yang tampil saat section ini di tengah layar
// =========================
import { useEffect, useState } from 'react'
import { CalendarPlus, Clock, Crown, MapPin, Navigation, Video } from 'lucide-react'
import { calUrl, dateText, eventTarget, hm, igUrl, mapsUrl, safeHref } from '../../shared/format.js'
import { cdn } from '../../shared/media.js'
import imgFlower from '../../assets/invitation/blush/flower-corner.webp'
import { IgLogo, MonogramMark } from '../../shared/ui.jsx'
import { coverSlides, vDEF_PORTRAIT } from './defaults.js'
import { BlurImg, Reveal, Slideshow, Typewriter, useAnim, useInv } from './motion.jsx'

// bunga pojok kartu ayat/hadits (hanya tampil di tema Romantic Blush, lihat theme-blush.css)
const vFLOWER = { '--flower': `url(${imgFlower})` }

export const Eye = ({ children, className = '' }) => <span className={`mb-1 block text-[10px] font-bold uppercase tracking-[0.2em] text-sky-300 ${className}`}>{children}</span>
export const H2 = ({ children, className = '' }) => <h2 className={`font-display text-[28px] font-bold leading-tight text-white ${className}`}>{children}</h2>
const sBTN_BLUE = 'flex w-full items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-blue-600/85 px-3 py-2.5 text-xs font-semibold text-white transition hover:bg-blue-600'
const sBTN_GLASS = 'flex w-full items-center justify-center gap-1.5 rounded-xl border border-white/25 bg-white/15 px-3 py-2.5 text-xs font-semibold text-white transition hover:bg-white/25'

function Countdown({ sDate, sStart }) {
  const bAnim = useAnim()
  const nTarget = eventTarget(sDate, sStart)
  const [nNow, setNow] = useState(Date.now())
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(t)
  }, [])
  if (!nTarget || nTarget < nNow) return <p className="my-4 text-center text-xs text-slate-300">{nTarget ? 'Alhamdulillah, acara telah berlangsung.' : 'Hitung mundur muncul setelah tanggal ditetapkan.'}</p>
  const n = Math.floor((nTarget - nNow) / 1000)
  const aParts = [['Hari', Math.floor(n / 86400)], ['Jam', Math.floor((n % 86400) / 3600)], ['Menit', Math.floor((n % 3600) / 60)], ['Detik', n % 60]]
  return (
    <div className="my-4 grid grid-cols-4 gap-1.5">
      {aParts.map(([sLabel, x], i) => (
        <div key={sLabel} className="g-card rounded-2xl px-1 py-2.5 text-center">
          <span className={`block overflow-hidden text-xl font-bold tabular-nums ${i === 3 ? 'text-sky-300' : 'text-white'}`}><span key={x} className={bAnim ? 'tick' : ''}>{String(x).padStart(2, '0')}</span></span>
          <span className="text-[10px] uppercase tracking-wider text-slate-300">{sLabel}</span>
        </div>
      ))}
    </div>
  )
}

// Kartu potret: label The Bride/The Groom + nama di pojok kiri bawah, logo IG (tautan) di pojok kanan bawah
function Person({ p, sSide }) {
  const sIg = igUrl(p.IgUrl)
  return (
    <div className="relative aspect-[3/4] overflow-hidden rounded-3xl border border-white/20 bg-slate-800 shadow-[0_8px_32px_rgba(0,0,0,.35)]">
      <BlurImg src={p.PhotoUrl ? cdn(p.PhotoUrl, 700) : vDEF_PORTRAIT[sSide]} alt={p.FullName} className="absolute inset-0 h-full w-full object-cover" />
      <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/15 to-transparent" />
      <div className="absolute inset-x-4 bottom-4 flex items-end justify-between gap-3 text-left">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-[0.25em] text-sky-300">The {sSide === 'BRIDE' ? 'Bride' : 'Groom'}</span>
          <h3 className="mt-0.5 font-display text-[24px] font-bold leading-tight text-white">{p.FullName || p.NickName}</h3>
          {p.ChildOrder && <p className="mt-1 text-[11px] font-semibold text-sky-200">{p.ChildOrder} dari</p>}
          {(p.FatherName || p.MotherName) && <p className="text-xs text-slate-200">Bapak {p.FatherName} &amp; Ibu {p.MotherName}</p>}
        </div>
        {sIg && <a href={sIg} target="_blank" rel="noopener noreferrer" aria-label={`Buka Instagram ${p.NickName}`} title={`Instagram ${p.NickName}`} className="ig-mark shrink-0 opacity-90 drop-shadow-[0_2px_6px_rgba(0,0,0,.6)] transition hover:-translate-y-0.5 hover:opacity-100 [&_img]:brightness-0 [&_img]:invert"><IgLogo nSize={38} /></a>}
      </div>
    </div>
  )
}

// Hero + ayat (Muslim) / kutipan
export function Opening() {
  const { vInv } = useInv()
  const g = vInv.Guest
  const c = vInv.Couples
  const vCfg = vInv.Config
  const bMuslim = vInv.Guest.Religion === 'MUSLIM'
  const { Verse: vVerse, Quote: sQuote } = vInv
  return (
    <>
      <header id="sec-home" data-bg="0" className="relative flex h-[420px] flex-col justify-end overflow-hidden border-b border-white/10 p-5 text-center">
        <Slideshow aSrc={coverSlides(vCfg)} nMs={6000} />
        <div className="absolute inset-0 bg-gradient-to-b from-slate-950/10 via-slate-950/35 to-slate-950/85" />
        {g.Vip && <span className="absolute right-4 top-10 flex items-center gap-1 rounded-full bg-gradient-to-r from-blue-600 to-sky-400 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider shadow"><Crown size={11} />VIP</span>}
        <div className="relative">
          <MonogramMark nHeight={48} className="mx-auto mb-3" />
          <span className="text-[10px] font-semibold uppercase tracking-[0.25em] text-sky-300">We Are Getting Married</span>
          {/* Blok nama selebar nama; hashtag rata kanan di ujung blok (seperti tanda tangan) */}
          <div className="mx-auto w-fit">
            <h1 className="my-1 font-display text-[40px] font-bold leading-none drop-shadow">{c.BRIDE.NickName} <span className="font-amp font-normal italic text-sky-300">&amp;</span> {c.GROOM.NickName}</h1>
            <p className="text-sm font-medium tracking-wide text-slate-100">{dateText(vCfg.EventDate)}</p>
            {vCfg.Hashtag && <p className="mt-1.5 text-right text-[10px] italic tracking-wide text-sky-200/70">{vCfg.Hashtag}</p>}
          </div>
        </div>
      </header>

      <section data-bg="0" className="g-sec px-5 py-8 text-center">
        <Reveal>
          {bMuslim && vVerse ? (
            <div className="scripture-box" style={vFLOWER}>
              <Eye className="mb-3">{vVerse.Ref}</Eye>
              <p lang="ar" dir="rtl" className="font-arab text-[22px] leading-[2.1] text-white">{vVerse.Arab}</p>
              <p className="mt-3 text-[13px] italic leading-relaxed text-slate-100/90">“{vVerse.Arti}”</p>
            </div>
          ) : (
            <><Eye className="mb-3">Sebuah Kutipan</Eye><p className="font-display text-xl italic leading-relaxed text-white">“{sQuote}”</p></>
          )}
        </Reveal>
      </section>
    </>
  )
}

// Mempelai (dipakai juga oleh Mode Interaktif)
export function CoupleSec() {
  const { vInv } = useInv()
  const c = vInv.Couples
  const bMuslim = vInv.Guest.Religion === 'MUSLIM'
  return (
    <>
      <section id="sec-couple" data-bg="1" className="g-sec-l px-5 py-8">
        <Reveal className="mb-5 text-center">
          <Eye>Mempelai</Eye>
          <H2>{bMuslim ? 'Assalamu’alaikum Wr. Wb.' : 'Salam Sejahtera'}</H2>
          <p className="mt-1.5 text-[13px] leading-relaxed text-slate-200">{bMuslim ? 'Dengan memohon rahmat dan ridho Allah SWT, kami bermaksud menyelenggarakan pernikahan kami:' : 'Dengan penuh sukacita, kami bermaksud menyelenggarakan pernikahan kami:'}</p>
        </Reveal>
        <Reveal nY={24}><Person p={c.BRIDE} sSide="BRIDE" /></Reveal>
        <div className="my-3 flex items-center justify-center gap-3">
          <span className="h-px w-12 bg-white/30" />
          <span className="font-amp text-3xl italic leading-none text-sky-300">&amp;</span>
          <span className="h-px w-12 bg-white/30" />
        </div>
        <Reveal nY={24}><Person p={c.GROOM} sSide="GROOM" /></Reveal>
      </section>
    </>
  )
}

// Save the Date: hitung mundur, akad & resepsi, lokasi
export function EventSec() {
  const { vInv } = useInv()
  const g = vInv.Guest
  const c = vInv.Couples
  const vCfg = vInv.Config
  const sCal = calUrl(vCfg, `Pernikahan ${c.BRIDE.NickName} & ${c.GROOM.NickName}`)
  return (
    <>
      <section id="sec-event" data-bg="2" className="g-sec px-5 py-8">
        <Reveal className="text-center">
          <Eye>Save The Date</Eye>
          <H2>Menuju Hari Bahagia</H2>
          <p className="mt-1 text-xs text-slate-200"><Typewriter sText={dateText(vCfg.EventDate)} /></p>
        </Reveal>
        <Countdown sDate={vCfg.EventDate} sStart={vCfg.AkadStart} />
        {g.Vip && (
          <Reveal><div className="mb-4 rounded-2xl border border-sky-400/60 bg-blue-600/30 p-3.5 backdrop-blur-md">
            <span className="mb-1 inline-block rounded-full bg-sky-400 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-slate-950">★ Akses Tamu VIP</span>
            <p className="mt-1 text-xs leading-relaxed text-blue-50">Silakan menuju <strong className="text-white">area tamu VIP</strong> dan tunjukkan undangan ini kepada penerima tamu.</p>
          </div></Reveal>
        )}
        <div className="space-y-3">
          {[['Akad Nikah', vCfg.AkadStart, vCfg.AkadEnd], ['Resepsi Pernikahan', vCfg.ResepStart, vCfg.ResepEnd]].map(([sName, a, b], i) => (
            <Reveal key={sName} nDelay={i * 120}><div className="g-card rounded-2xl p-4">
              <span className="text-[10px] font-bold uppercase tracking-widest text-sky-300">{sName}</span>
              <h3 className="mt-0.5 text-sm font-bold text-white">{dateText(vCfg.EventDate)}</h3>
              <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-200"><Clock size={13} className="text-sky-300" />Pukul {hm(a)} – {hm(b)} WIB</p>
              {vCfg.VenueName && <p className="mt-0.5 flex items-start gap-1.5 text-xs text-slate-200"><MapPin size={13} className="mt-0.5 shrink-0 text-sky-300" />{vCfg.VenueName}</p>}
            </div></Reveal>
          ))}
          <Reveal><div className="g-card-d rounded-2xl p-4 text-center">
            <MapPin size={18} className="mx-auto text-sky-300" />
            <h3 className="mt-1.5 text-sm font-bold">{vCfg.VenueName || 'Lokasi segera diumumkan'}</h3>
            {vCfg.VenueAddr && <p className="mt-1 text-xs leading-relaxed text-slate-300">{vCfg.VenueAddr}</p>}
            {vCfg.VenueName && (
              <div className={`mt-3 grid gap-2 ${sCal ? 'grid-cols-2' : ''}`}>
                <a href={mapsUrl(vCfg)} target="_blank" rel="noopener noreferrer" className={sBTN_BLUE}><Navigation size={14} />Google Maps</a>
                {sCal && <a href={sCal} target="_blank" rel="noopener noreferrer" className={sBTN_GLASS}><CalendarPlus size={14} />Kalender</a>}
              </div>
            )}
          </div></Reveal>
        </div>
      </section>
    </>
  )
}

// Live streaming: hanya tampil bila link sudah diisi admin (bisa untuk akad maupun resepsi)
export function LiveSec() {
  const { vInv } = useInv()
  const sLive = safeHref(vInv.Config.LiveUrl)
  if (!sLive) return null
  return (
    <>
      <section data-bg="2" className="g-sec-l px-5 py-6">
        <Reveal><div className="g-card-d flex items-center justify-between gap-2.5 rounded-2xl p-3.5">
          <div>
            <span className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-sky-400"><Video size={12} />Live Streaming</span>
            <p className="mt-0.5 text-xs text-slate-200">Saksikan momen bahagia kami secara daring.</p>
          </div>
          <a href={sLive} target="_blank" rel="noopener noreferrer" className="shrink-0 rounded-xl bg-blue-600/90 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-500">Tonton</a>
        </div></Reveal>
      </section>
    </>
  )
}

export default function InvitationTop() {
  return (
    <>
      <Opening />
      <CoupleSec />
      <EventSec />
      <LiveSec />
    </>
  )
}
