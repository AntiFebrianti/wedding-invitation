// =========================
// SAMPUL: slideshow foto + gradasi gelap, judul di atas, kartu nama tamu kaca + tombol bulat di bawah
// Layar pendek (HP kecil / posisi miring): logo & catatan disembunyikan, jarak dirapatkan,
// dan isi bisa di-scroll sehingga tombol Buka Undangan tidak pernah terpotong.
// =========================
import { Mail, Sparkles } from 'lucide-react'
import { dateText } from '../../shared/format.js'
import { MonogramMark } from '../../shared/ui.jsx'
import { Slideshow, useInv } from './motion.jsx'

const sBTN = 'flex w-full items-center justify-center gap-2 rounded-full px-5 py-3 text-xs font-bold uppercase tracking-wider shadow-xl backdrop-blur-md transition active:scale-95'
const sBTN_1 = 'bg-white/90 text-slate-950 hover:bg-white'
const sBTN_2 = 'border border-white/40 bg-blue-600/45 text-white hover:bg-blue-600/70'

// onOpen('CLASSIC' | 'ROOM'). bRoom: admin mengaktifkan Mode Interaktif; sLast: mode terakhir tamu (tombolnya ditonjolkan)
export default function Cover({ aSlides, onOpen, bRoom = false, sLast = 'CLASSIC' }) {
  const { vInv } = useInv()
  const { Guest: g, Couples: c, Config: vCfg } = vInv
  return (
    <section className="relative h-full overflow-hidden bg-slate-950 text-center text-white">
      <Slideshow aSrc={aSlides} />
      <div className="absolute inset-0 bg-gradient-to-b from-[rgba(9,13,22,.35)] to-[rgba(9,13,22,.88)]" />
      <div className="relative flex h-full flex-col items-center justify-between gap-4 overflow-y-auto px-5 pb-8 pt-14 [@media(max-height:560px)]:pb-5 [@media(max-height:560px)]:pt-10">
      <div className="relative mt-1">
        <p className="text-[10px] font-semibold uppercase tracking-[0.26em] text-sky-300">The Wedding Of</p>
        <h1 className="my-1.5 font-display text-4xl font-bold tracking-tight drop-shadow">{c.BRIDE.NickName} <span className="font-amp font-normal italic text-sky-300">&amp;</span> {c.GROOM.NickName}</h1>
        <p className="text-[11px] uppercase tracking-widest text-slate-200">{dateText(vCfg.EventDate)}</p>
        <MonogramMark nHeight={64} className="mx-auto mt-6 [@media(max-height:620px)]:mt-3 [@media(max-height:620px)]:h-11 [@media(max-height:620px)]:w-auto [@media(max-height:500px)]:hidden" />
      </div>
      <div className="relative w-full space-y-3">
        <div className="rounded-2xl border border-white/20 bg-slate-950/45 p-4 shadow-xl backdrop-blur-md">
          {g.Vip && <div className="mb-1.5 inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-blue-600 to-sky-400 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider shadow"><span>★</span> Undangan Khusus VIP</div>}
          <p className="mb-0.5 text-[11px] text-slate-300">Kepada Yth. Bapak/Ibu/Saudara/i:</p>
          <h2 className="text-base font-bold leading-snug">{g.FullName}</h2>
          <p className="mt-1.5 text-[10px] text-slate-400 [@media(max-height:480px)]:hidden">Mohon maaf bila ada kesalahan penulisan nama atau gelar.</p>
        </div>
        <button onClick={() => onOpen('CLASSIC')} className={`${sBTN} ${bRoom && sLast === 'ROOM' ? sBTN_2 : sBTN_1}`}>
          <Mail size={15} />
          <span>Buka Undangan</span>
        </button>
        {bRoom && (
          <button onClick={() => onOpen('ROOM')} className={`${sBTN} ${sLast === 'ROOM' ? sBTN_1 : sBTN_2}`}>
            <Sparkles size={15} />
            <span>Mode Interaktif</span>
          </button>
        )}
      </div>
      </div>
    </section>
  )
}
