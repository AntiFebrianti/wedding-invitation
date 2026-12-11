// =========================
// UNDANGAN TAMU (/inv/:sToken) - gaya kaca gelap di dalam bingkai HP (laptop & HP), tombol layar penuh
// - Tidak ada tombol Regular/VIP/Admin untuk tamu. ?preview=1 = pratinjau dari dashboard (tidak tercatat "dibuka").
// - Tombol musik & layar penuh menjadi transparan selama layar di-scroll agar tidak menutupi isi.
// - Mode Interaktif (bila diaktifkan admin): tamu memilih di sampul; pilihan terakhir diingat di HP tamu.
//   Ruangan tampil penuh layar tanpa bingkai HP; bingkai HP (berisi bagian undangan) muncul saat benda diketuk.
//   Musik bisa berbeda per mode (RoomMusic); kode ruangan dimuat terpisah (lazy) agar versi biasa tetap ringan.
// =========================
import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { CalendarDays, Gift, Home, Image as ImageIcon, Maximize2, MessageCircle, Minimize2, Music, Sparkles, Users, VolumeX } from 'lucide-react'
import { useParams, useSearchParams } from 'react-router-dom'
import { apiFetch } from '../../shared/api.service.js'
import { applyRange, focusStyle } from '../../shared/media.js'
import Cover from './Cover.jsx'
import { bgSlides, coverSlides } from './defaults.js'
import InvitationBottom from './InvitationBottom.jsx'
import InvitationTop from './InvitationTop.jsx'
import { animAllowed, InvContext, useProgressive } from './motion.jsx'
import { readRespKey } from './RsvpGroup.jsx'

const RoomMode = lazy(() => import('./room/RoomMode.jsx'))
const RoomPanel = lazy(() => import('./room/RoomPanel.jsx'))
const sVIEW_KEY = 'mud.invView'
const readView = () => { try { return localStorage.getItem(sVIEW_KEY) === 'ROOM' ? 'ROOM' : 'CLASSIC' } catch { return 'CLASSIC' } }

export const scrollToSec = (sId) => document.getElementById(sId)?.scrollIntoView({ behavior: 'smooth', block: 'start' })

// Latar foto di dalam bingkai: diam saat isi di-scroll, berganti halus mengikuti section (atribut data-bg)
function FrameBg({ aBg, bOpen }) {
  const [nIdx, setIdx] = useState(0)
  const nUpTo = useProgressive(nIdx % aBg.length, aBg.length)
  useEffect(() => {
    if (!bOpen || !('IntersectionObserver' in window)) return undefined
    const vRoot = document.getElementById('phone-screen')
    const vIo = new IntersectionObserver(
      (aE) => aE.forEach((vE) => vE.isIntersecting && setIdx(Number(vE.target.dataset.bg) || 0)),
      { root: vRoot, rootMargin: '-45% 0px -45% 0px' },
    )
    document.querySelectorAll('#phone-screen [data-bg]').forEach((vEl) => vIo.observe(vEl))
    return () => vIo.disconnect()
  }, [bOpen])
  return (
    <div className="pointer-events-none absolute inset-0 z-0" aria-hidden="true">
      {aBg.slice(0, nUpTo + 1).map((sSrc, i) => <img key={sSrc + i} src={sSrc} alt="" decoding="async" style={focusStyle(sSrc)} className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-[1200ms] ${i === nIdx % aBg.length ? 'opacity-100' : 'opacity-0'}`} />)}
      <div className="absolute inset-0 bg-gradient-to-b from-slate-900/55 to-slate-900/70" />
    </div>
  )
}

const aDOCK = [['sec-home', 'Home', Home], ['sec-couple', 'Mempelai', Users], ['sec-event', 'Acara', CalendarDays], ['sec-gallery', 'Galeri', ImageIcon], ['sec-rsvp', 'RSVP', MessageCircle], ['sec-gift', 'Gift', Gift]]

function Message({ sTitle, sText }) {
  return (
    <div className="grid min-h-full place-items-center bg-[#050a14] p-8 text-center font-jakarta text-white">
      <div><p className="font-display text-3xl font-bold">{sTitle}</p><p className="mt-2 text-sm text-slate-300">{sText}</p></div>
    </div>
  )
}

export default function InvitationPage() {
  const { sToken } = useParams()
  const [vParams] = useSearchParams()
  const bPreview = vParams.get('preview') === '1'
  const [vInv, setInv] = useState(null)
  const [sError, setError] = useState('')
  const [bOpen, setOpen] = useState(false)
  const [bPlay, setPlay] = useState(false)
  const [bFull, setFull] = useState(false)
  const [bScrolling, setScrolling] = useState(false)
  const [sViewSel, setViewSel] = useState(readView)
  const [sItem, setItem] = useState(null)   // benda ruangan yang sedang dibuka
  const vTrackUrl = useRef('')
  const vScr = useRef(null)
  const vAudio = useRef(null)
  const vScrollTimer = useRef(null)

  useEffect(() => {
    const vQ = new URLSearchParams()
    if (bPreview) vQ.set('preview', 'true')
    if (readRespKey(sToken)) vQ.set('rk', readRespKey(sToken)) // undangan grup: tampilkan isian milik perangkat ini
    apiFetch(`/invitation/${encodeURIComponent(sToken)}${vQ.size ? '?' + vQ : ''}`, { bSkipAuthRedirect: true })
      .then(setInv)
      .catch((e) => setError(e.nHttp === 404 ? 'not-found' : e.message))
  }, [sToken, bPreview])

  useEffect(() => {
    const fn = () => !document.fullscreenElement && setFull(false)
    document.addEventListener('fullscreenchange', fn)
    return () => {
      document.removeEventListener('fullscreenchange', fn)
      vAudio.current?.pause()
    }
  }, [])

  const vCtx = useMemo(() => ({ vInv, setInv, sToken, bAnim: animAllowed(vInv?.Config?.AnimMode) }), [vInv, sToken])

  if (sError === 'not-found') return <Message sTitle="Undangan tidak ditemukan" sText="Periksa kembali link yang dikirim lewat WhatsApp." />
  if (sError) return <Message sTitle="Gagal memuat undangan" sText={sError} />
  if (!vInv) return <Message sTitle="Memuat undangan…" sText="" />

  const vCfg = vInv.Config
  const aCover = coverSlides(vCfg)
  const sView = vCfg.RoomMode ? sViewSel : 'CLASSIC'   // admin mematikan Mode Interaktif -> selalu versi biasa
  const trackFor = (s) => (s === 'ROOM' ? vInv.RoomMusic || vInv.Music : vInv.Music)
  // Putar lagu milik mode; lagu sama -> tidak diulang dari awal
  const playTrack = (vT, bGo) => {
    if (!vT?.Url) {
      vAudio.current?.pause()
      vAudio.current = null
      vTrackUrl.current = ''
      setPlay(false)
      return
    }
    if (vTrackUrl.current !== vT.Url) {
      vAudio.current?.pause()
      vAudio.current = new Audio(vT.Url)
      applyRange(vAudio.current, vT.StartSec, vT.EndSec)   // bagian lagu pilihan admin
      vTrackUrl.current = vT.Url
    }
    vAudio.current.volume = Math.min(1, Math.max(0.05, (vCfg.MusicVol ?? 60) / 100))
    if (bGo) vAudio.current.play().then(() => setPlay(true)).catch(() => setPlay(false))
  }
  const switchView = (s, bGo = bPlay) => {
    setViewSel(s)
    setItem(null)
    try { localStorage.setItem(sVIEW_KEY, s) } catch { /* mode privat */ }
    vScr.current?.scrollTo(0, 0)
    playTrack(trackFor(vCfg.RoomMode ? s : 'CLASSIC'), bGo)
  }
  const openItem = (sId) => {
    setItem(sId)
    vScr.current?.scrollTo(0, 0)
  }

  const toggleMusic = () => {
    if (!vAudio.current) return
    if (bPlay) vAudio.current.pause()
    else vAudio.current.play().catch(() => {})
    setPlay(!bPlay)
  }
  // Layar penuh: bingkai melebar memenuhi layar; Android/laptop juga memakai Fullscreen API (iPhone Safari tidak mendukung)
  const toggleFull = () => {
    const bNext = !bFull
    setFull(bNext)
    try {
      if (bNext && document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(() => {})
      else if (!bNext && document.fullscreenElement) document.exitFullscreen().catch(() => {})
    } catch {
      /* abaikan */
    }
  }
  const onOpen = (sMode = 'CLASSIC') => {
    switchView(sMode, true)
    setOpen(true)
  }
  const bRoom = bOpen && sView === 'ROOM'
  const bRoomBare = bRoom && !sItem   // ruangan tanpa jendela: bingkai HP & tombolnya disembunyikan
  const onScroll = () => {
    if (!bScrolling) setScrolling(true)
    clearTimeout(vScrollTimer.current)
    vScrollTimer.current = setTimeout(() => setScrolling(false), 700)
  }

  return (
    <InvContext.Provider value={vCtx}>
      <div className={`fixed inset-0 overflow-hidden bg-[#050a14] font-jakarta ${vCfg.GlassMode === 'FLAT' ? 'flat' : ''}`}>
        <div className="desk-grid absolute inset-0" aria-hidden="true">
          <img src={aCover[0]} alt="" style={focusStyle(aCover[0])} className="absolute inset-0 h-full w-full object-cover" />
          <div className="absolute inset-0" style={{ background: 'radial-gradient(circle at 20% 25%,rgba(29,78,216,.32),transparent 50%),radial-gradient(circle at 80% 75%,rgba(14,165,233,.24),transparent 50%),linear-gradient(135deg,rgba(4,8,17,.72) 0%,rgba(11,19,36,.65) 50%,rgba(23,37,84,.76) 100%)' }} />
        </div>

        {bPreview && <div className="absolute left-1/2 top-3 z-[46] -translate-x-1/2 rounded-full border border-white/15 bg-blue-600/90 px-3.5 py-1.5 text-[11px] font-semibold text-white shadow-2xl">Pratinjau admin · {vInv.Guest.FullName}</div>}

        {bRoom && (
          <Suspense fallback={<div className="absolute inset-0 z-[15] grid place-items-center bg-[#102e54] text-xs text-sky-200">Menyiapkan ruangan…</div>}>
            <RoomMode onPick={(s) => (s ? openItem(s) : setItem(null))} onClassic={() => switchView('CLASSIC')} bDim={!!sItem}
              vMusic={{ bHas: !!trackFor('ROOM')?.Url, bPlay, onToggle: toggleMusic }} />
          </Suspense>
        )}

        <main onClick={bRoom && sItem ? (e) => e.target === e.currentTarget && setItem(null) : undefined}
          className={`relative flex h-full items-center justify-center px-3 ${bRoom ? 'z-20' : 'z-10'} ${bRoomBare ? 'invisible' : ''} ${bPreview ? 'pt-12' : ''}`}>
          <div id="phone-frame" className={bFull
            ? 'fixed inset-0 z-[45] flex flex-col overflow-hidden bg-slate-950 pt-[env(safe-area-inset-top)]'
            : 'frame-h relative flex w-full max-w-[348px] flex-col overflow-hidden rounded-[42px] border-8 border-slate-800/90 bg-slate-900/40 shadow-[0_0_0_1.5px_rgba(148,163,184,.35),0_28px_70px_rgba(0,0,0,.72),0_0_55px_rgba(56,189,248,.2)] backdrop-blur-xl'}>
            {!bFull && <div className="pointer-events-none absolute left-1/2 top-[9px] z-[60] flex h-[22px] w-[102px] -translate-x-1/2 items-center justify-end rounded-full border border-white/10 bg-[#060a12] pr-[9px]" aria-hidden="true"><span className="h-2 w-2 rounded-full border border-slate-700 bg-slate-800" /></div>}
            <FrameBg aBg={bgSlides(vCfg)} bOpen={bOpen} />

            <div id="phone-screen" ref={vScr} onScroll={onScroll} className={`phone-scr relative z-10 h-full overflow-y-auto overflow-x-hidden scroll-smooth text-white ${bFull ? '' : 'scroll-pt-9'}`}>
              {vCfg.Archived && <div className="bg-sky-500/20 px-4 pb-2.5 pt-10 text-center text-xs font-medium text-sky-100 backdrop-blur">Acara telah berlangsung. Terima kasih atas doa dan kehadirannya.</div>}
              {bOpen && sView === 'CLASSIC' && (
                <>
                  <InvitationTop />
                  <InvitationBottom />
                  {/* Layar penuh di iPhone: beri ruang untuk garis home (safe area); di HP lain nilainya 0 */}
                  <nav className={`sticky bottom-0 z-30 grid grid-cols-6 border-t border-white/15 bg-slate-950/75 px-1 pt-1.5 text-center backdrop-blur-xl ${bFull ? 'pb-[calc(.375rem+env(safe-area-inset-bottom))]' : 'pb-1.5'}`} aria-label="Navigasi undangan">
                    {aDOCK.map(([sId, sLbl, Icon]) => <button key={sId} onClick={() => scrollToSec(sId)} className="flex flex-col items-center gap-0.5 py-0.5 text-[10px] font-semibold text-slate-300 hover:text-sky-300"><Icon size={16} />{sLbl}</button>)}
                  </nav>
                </>
              )}
              {bRoom && sItem && <Suspense fallback={null}><RoomPanel sId={sItem} onClose={() => setItem(null)} /></Suspense>}
            </div>

            {/* Sampul menutupi layar; saat dibuka bergeser naik dan memudar */}
            <div className={`absolute inset-0 z-40 ${vCtx.bAnim ? 'cover-ov' : ''} ${bOpen ? (vCtx.bAnim ? 'opened' : 'hidden') : ''}`}><Cover aSlides={aCover} onOpen={onOpen} bRoom={!!vCfg.RoomMode} sLast={sViewSel} /></div>

            <div className={`absolute right-3 z-[41] flex flex-col gap-1.5 transition-opacity duration-300 ${bOpen ? (bRoom ? 'bottom-4' : 'bottom-16') : bFull ? 'top-4' : 'top-10'} ${bScrolling ? 'pointer-events-none opacity-20' : 'opacity-100'}`}>
              {bOpen && trackFor(sView)?.Url && <button onClick={toggleMusic} aria-label={bPlay ? 'Jeda musik' : 'Putar musik'} title="Putar / jeda musik" className={`grid h-9 w-9 place-items-center rounded-full border border-white/25 text-white shadow-lg backdrop-blur-md transition hover:bg-blue-600 ${bPlay ? 'spin-disc bg-blue-600' : 'bg-slate-950/75'}`}>{bPlay ? <Music size={15} /> : <VolumeX size={15} />}</button>}
              {bOpen && vCfg.RoomMode && sView === 'CLASSIC' && <button onClick={() => switchView('ROOM')} aria-label="Mode interaktif" title="Mode interaktif (ruangan)" className="grid h-9 w-9 place-items-center rounded-full border border-white/25 bg-slate-950/75 text-white shadow-lg backdrop-blur-md transition hover:bg-blue-600"><Sparkles size={15} /></button>}
              <button onClick={toggleFull} aria-label={bFull ? 'Keluar layar penuh' : 'Layar penuh'} title={bFull ? 'Keluar layar penuh' : 'Layar penuh'} className="grid h-9 w-9 place-items-center rounded-full border border-white/25 bg-slate-950/75 text-white shadow-lg backdrop-blur-md transition hover:bg-blue-600">{bFull ? <Minimize2 size={15} /> : <Maximize2 size={15} />}</button>
            </div>
          </div>
        </main>
      </div>
    </InvContext.Provider>
  )
}
