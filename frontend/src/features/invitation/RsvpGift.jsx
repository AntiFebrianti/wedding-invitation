// =========================
// RSVP + UCAPAN (bertingkat 5 per halaman) dan WEDDING GIFT (tab Anti | Asep)
// =========================
import { useState } from 'react'
import { CheckCircle2, Copy, Gift, MessageCircle, QrCode, Send } from 'lucide-react'
import { apiFetch } from '../../shared/api.service.js'
import { copyText } from '../../shared/copy.js'
import { ago } from '../../shared/format.js'
import { PagerBar, usePaged } from '../../shared/Paged.jsx'
import { useToast } from '../../shared/Toast.jsx'
import { Eye, H2 } from './InvitationTop.jsx'
import { InFrame, Reveal, useInv } from './motion.jsx'
import PaxPicker from './PaxPicker.jsx'
import RsvpGroup from './RsvpGroup.jsx'

export const Head = ({ sEye, sTitle, sSub }) => (
  <Reveal className="mb-4 text-center"><Eye>{sEye}</Eye><H2>{sTitle}</H2>{sSub && <p className="mx-auto mt-1 max-w-xs text-xs leading-relaxed text-slate-200">{sSub}</p>}</Reveal>
)
const sGLASS_IN = 'w-full rounded-xl border border-white/20 bg-white/15 px-3 py-2.5 text-base sm:text-[13px] text-white placeholder:text-slate-300 backdrop-blur-md focus:border-sky-400 focus:outline-none disabled:opacity-80'

export function Rsvp() {
  const toast = useToast()
  const { vInv, setInv, sToken } = useInv()
  const g = vInv.Guest
  const nDefaultPax = Math.min(4, Math.max(1, g.MaxPax || 1)) // perkiraan awal dari jenis pendamping
  const [bEdit, setEdit] = useState(!g.RsvpStatus)
  const [sStatus, setStatus] = useState(g.RsvpStatus || 'HADIR')
  const [nPax, setPax] = useState(g.RsvpPax || nDefaultPax)
  const [sWish, setWish] = useState(g.MyWish || '') // ucapan sendiri sebelumnya (diganti, bukan ditambah)
  const [bBusy, setBusy] = useState(false)
  const pw = usePaged(vInv.Wishes, 5)

  const submit = async (e) => {
    e.preventDefault()
    setBusy(true)
    try {
      const vOut = await apiFetch(`/invitation/${encodeURIComponent(sToken)}/rsvp`, { sMethod: 'POST', vBody: { status: sStatus, pax: sStatus === 'HADIR' ? Number(nPax) : 0, wish: sWish.trim() }, bSkipAuthRedirect: true })
      setInv({ ...vInv, Guest: vOut.Guest, Wishes: vOut.Wishes })
      setWish(vOut.Guest.MyWish || '')
      setEdit(false)
      toast.success('Terima kasih! Konfirmasi tersimpan.')
    } catch (vError) {
      toast.error(vError.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <section id="sec-rsvp" data-bg="0" className="g-sec-l px-5 py-8">
      <Head sEye="RSVP & Ucapan" sTitle="Konfirmasi Kehadiran" sSub={g.IsGroup ? 'Setiap anggota grup mengisi kehadirannya masing-masing.' : 'Mohon konfirmasi kehadiran dan jumlah yang akan datang.'} />
      {vInv.Config.Archived ? (
        <p className="g-card rounded-2xl p-4 text-center text-xs text-slate-200">Konfirmasi kehadiran sudah ditutup.</p>
      ) : g.IsGroup ? (
        <RsvpGroup sGlassIn={sGLASS_IN} />
      ) : !bEdit && g.RsvpStatus ? (
        <div className="g-card rounded-2xl p-4 text-center">
          <CheckCircle2 className="mx-auto text-emerald-300" />
          <p className="mt-2 text-[13px] text-slate-100">Terima kasih, <b>{g.FullName}</b>.<br />Status: <b>{g.RsvpStatus === 'HADIR' ? `Hadir · ${g.RsvpPax} orang` : 'Tidak hadir'}</b></p>
          <button onClick={() => { setWish(g.MyWish || ''); setEdit(true) }} className="mt-3 rounded-xl border border-white/25 bg-white/15 px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/25">Ubah konfirmasi</button>
        </div>
      ) : (
        <Reveal><form onSubmit={submit} className="space-y-2.5">
          <input className={sGLASS_IN} value={g.FullName} disabled aria-label="Nama" />
          <div className="grid grid-cols-2 gap-2">
            {[['HADIR', 'Hadir'], ['TIDAK_HADIR', 'Tidak Hadir']].map(([k, s]) => (
              <button type="button" key={k} onClick={() => setStatus(k)} className={`rounded-xl border px-3 py-2.5 text-xs font-semibold transition ${sStatus === k ? 'border-sky-400 bg-blue-600/80 text-white' : 'border-white/20 bg-white/10 text-slate-200 hover:bg-white/20'}`}>{s}</button>
            ))}
          </div>
          {sStatus === 'HADIR' && <PaxPicker nValue={Number(nPax)} onChange={setPax} />}
          <textarea className={sGLASS_IN + ' min-h-[80px]'} value={sWish} onChange={(e) => setWish(e.target.value)} maxLength={400} placeholder="Tulis doa & ucapan terbaik untuk mempelai (opsional)" />
          {g.MyWish && <p className="-mt-1 text-left text-[10px] text-slate-300">Ucapan Anda sebelumnya akan diganti dengan isi kolom ini. Kosongkan untuk menghapus.</p>}
          <button type="submit" disabled={bBusy} className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-blue-600/90 px-4 py-2.5 text-xs font-bold text-white shadow transition hover:bg-blue-600 disabled:opacity-60"><Send size={14} />{bBusy ? 'Mengirim…' : 'Kirim Konfirmasi & Ucapan'}</button>
        </form></Reveal>
      )}

      <div className="mt-6">
        <p className="mb-2.5 flex items-center gap-1.5 text-[13px] font-semibold text-white"><MessageCircle size={15} className="text-sky-300" />Ucapan & Doa ({vInv.Wishes.length})</p>
        <div className="space-y-2">
          {pw.aPage.map((w) => (
            <div key={w.WishId} className="g-card rounded-2xl p-3">
              <div className="mb-1 flex items-center justify-between gap-2">
                <b className="text-xs text-white">{w.Name}</b>
                {w.RsvpStatus
                  ? <span className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-bold ${w.RsvpStatus === 'HADIR' ? 'border-sky-400/30 bg-sky-500/25 text-sky-200' : 'border-white/20 bg-white/15 text-slate-300'}`}>{w.RsvpStatus === 'HADIR' ? 'Hadir' : 'Tidak Hadir'}</span>
                  : <span className="shrink-0 text-[10px] text-slate-400">{ago(w.CreatedAt)}</span>}
              </div>
              <p className="text-[13px] leading-relaxed text-slate-200">{w.Text}</p>
            </div>
          ))}
          {!vInv.Wishes.length && <p className="py-3 text-center text-xs text-slate-300">Belum ada ucapan. Jadilah yang pertama!</p>}
        </div>
        <PagerBar p={pw} bDark />
      </div>
    </section>
  )
}

export function Gifts() {
  const toast = useToast()
  const { vInv } = useInv()
  const { Couples: c, Gifts: vGifts } = vInv
  const [sSide, setSide] = useState('BRIDE')
  const [vQr, setQr] = useState(null)
  if (!vGifts.Accounts.length && !Object.values(vGifts.Addresses).some((a) => a.Address)) return null
  const aAcc = vGifts.Accounts.filter((a) => a.Side === sSide)
  const vAddr = vGifts.Addresses[sSide]

  return (
    <section id="sec-gift" data-bg="1" className="g-sec-l px-5 py-8">
      <Head sEye="Wedding Gift" sTitle="Tanda Kasih" sSub="Doa restu Anda merupakan karunia terindah bagi kami. Namun apabila ingin memberikan tanda kasih, dapat melalui:" />
      <div className="mb-4 grid grid-cols-2 gap-1 rounded-2xl border border-white/15 bg-white/10 p-1" role="tablist" aria-label="Pilih mempelai">
        {['BRIDE', 'GROOM'].map((k) => (
          <button key={k} role="tab" aria-selected={sSide === k} onClick={() => setSide(k)} className={`rounded-xl py-2.5 text-[13px] font-semibold transition ${sSide === k ? 'bg-blue-600 text-white shadow' : 'text-slate-300 hover:text-white'}`}>{c[k].NickName}</button>
        ))}
      </div>
      <div className="space-y-3">
        {aAcc.map((a, i) => (
          <Reveal key={a.AccId + sSide} nDelay={i * 100}><div className="g-card-d rounded-2xl p-4">
            <div className="mb-1.5 flex items-center justify-between gap-2"><span className="text-xs font-bold uppercase tracking-wide text-white">{a.BankName}</span><Gift size={16} className="text-sky-300/70" /></div>
            <p className="my-0.5 text-base font-bold tabular-nums tracking-widest text-white">{a.AccNo}</p>
            <p className="mb-2.5 text-xs text-slate-300">a.n. {a.HolderName}</p>
            <div className={`grid gap-2 ${a.QrUrl ? 'grid-cols-2' : ''}`}>
              <button onClick={() => copyText(a.AccNo, toast, 'Nomor rekening')} className="flex items-center justify-center gap-1.5 rounded-xl border border-white/20 bg-white/15 px-3 py-2 text-xs font-semibold text-white hover:bg-white/25"><Copy size={13} />Salin Nomor</button>
              {a.QrUrl && <button onClick={() => setQr(a)} className="flex items-center justify-center gap-1.5 rounded-xl border border-white/20 bg-white/15 px-3 py-2 text-xs font-semibold text-white hover:bg-white/25"><QrCode size={13} />Lihat QR</button>}
            </div>
          </div></Reveal>
        ))}
        {!aAcc.length && <p className="text-center text-xs text-slate-300">Belum ada rekening untuk {c[sSide].NickName}.</p>}
        {vAddr?.Address && (
          <div className="g-card rounded-2xl p-3.5">
            <div className="mb-1 flex items-center justify-between gap-2">
              <span className="flex items-center gap-1.5 text-xs font-bold text-white"><Gift size={14} className="text-sky-300" />Alamat Kirim Kado</span>
              <button onClick={() => copyText(`${vAddr.ReceiverName}, ${vAddr.Address}`, toast, 'Alamat')} className="text-[11px] font-semibold text-sky-300 hover:underline">Salin Alamat</button>
            </div>
            <p className="text-[13px] leading-relaxed text-slate-200">{vAddr.Address}</p>
            {vAddr.ReceiverName && <p className="mt-0.5 text-[11px] text-slate-300">Penerima: {vAddr.ReceiverName}{vAddr.Phone ? ` · ${vAddr.Phone}` : ''}</p>}
          </div>
        )}
      </div>
      {vQr && (
        <InFrame>
          <div className="absolute inset-0 z-[70] flex flex-col items-center justify-center bg-slate-950/90 p-5 backdrop-blur-md" onClick={() => setQr(null)}>
            <p className="mb-3 text-xs font-semibold text-white">QR {vQr.BankName} · a.n. {vQr.HolderName}</p>
            <img src={vQr.QrUrl} alt={`QR ${vQr.BankName}`} className="max-h-[60%] rounded-2xl bg-white p-2" />
            <button className="mt-3 rounded-full bg-white/15 px-4 py-1.5 text-xs font-semibold text-white">Tutup</button>
          </div>
        </InFrame>
      )}
    </section>
  )
}
