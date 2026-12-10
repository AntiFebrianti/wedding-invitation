// =========================
// MYWUDINV003 - KIRIM WHATSAPP: antrean per kategori lewat wa.me
// Buka WA -> kirim di HP -> kembali -> "Ya, terkirim" -> tamu berikutnya otomatis muncul.
// Tamu berstatus OPENED (dibuka tapi belum dikonfirmasi) selalu didahulukan agar tidak ada yang terlewat.
// Sertakan poster (opsional, default mati): laptop = poster disalin ke clipboard lalu Ctrl+V di WhatsApp;
// HP = menu Bagikan berisi gambar poster + teks undangan sebagai keterangan.
// =========================
import { useState } from 'react'
import { AlertTriangle, CheckCircle2, Crown, ImageIcon, MessageCircle, PartyPopper, Phone, RotateCcw, Send, SkipForward, Users } from 'lucide-react'
import { Link } from 'react-router-dom'
import { PageHead } from '../../shared/AppLayout.jsx'
import { ago, bCAN_SHARE, bIS_MOBILE, openWhatsApp, renderMessage, sideNick, timeGreet } from '../../shared/format.js'
import { useToast } from '../../shared/Toast.jsx'
import { Badge, Btn, Card, Label, Segmented, Select, Spinner } from '../../shared/ui.jsx'
import { api, useLoad } from '../../shared/useLoad.js'
import PosterPanel from './PosterPanel.jsx'
import TemplateEditor, { Bubble } from './TemplateEditor.jsx'

const sSENDER_KEY = 'mud.senderId'
const sMODE_KEY = 'mud.waMode'
const sPOSTER_KEY = 'mud.waPoster'
const readLocal = (sKey) => {
  try {
    return localStorage.getItem(sKey)
  } catch {
    return null
  }
}
const writeLocal = (sKey, sValue) => {
  try {
    localStorage.setItem(sKey, sValue)
  } catch {
    /* penyimpanan browser tidak tersedia */
  }
}
const readSender = () => Number(readLocal(sSENDER_KEY)) || null
// Cara kirim diingat PER NOMOR pengirim di perangkat ini, mis. WA Asep = Aplikasi (Desktop), WA Anti = WhatsApp Web
const readModeMap = () => {
  try {
    return JSON.parse(readLocal(sMODE_KEY + 'BySender') || '{}')
  } catch {
    return {}
  }
}

export default function SendingPage() {
  const { vData: aGuests, setData, bLoading, bBusy, act } = useLoad('/guests')
  const { vData: vSet } = useLoad('/settings')
  const { vData: vContent, setData: setContent, act: actContent } = useLoad('/content')
  const [sCat, setCat] = useState('')
  const [sSide, setSide] = useState('')
  const [aSkip, setSkip] = useState([])
  const [iSender, setSender] = useState(readSender)
  const sDefMode = readLocal(sMODE_KEY) || (bIS_MOBILE ? 'app' : 'web')
  const [sMode, setMode] = useState(() => readModeMap()[readSender()] || sDefMode)
  const [bPoster, setPoster] = useState(() => readLocal(sPOSTER_KEY) === 'Y')
  const [vPost, setPost] = useState(null)   // poster siap kirim: { iId, sLang, vBlob }
  const toast = useToast()

  if (bLoading || !aGuests || !vSet || !vContent) return <Spinner />

  const aCats = vSet.Categories
  const aSenders = vSet.Senders
  const vSender = aSenders.find((s) => s.SenderId === iSender) || aSenders[0]
  const vCatName = Object.fromEntries(aCats.map((c) => [c.CategoryId, c.Name]))
  // Tamu perorangan tanpa nomor WA = undangan cetak, tidak masuk antrean kirim
  const inGroup = (g, c = sCat) => (g.GuestType === 'GROUP' || !!g.WaNo) && (!c || String(g.CategoryId) === c) && (!sSide || g.Side === sSide)
  const aGroup = aGuests.filter((g) => inGroup(g))
  const nSent = aGroup.filter((g) => g.WaStatus === 'SENT').length
  const nOpened = aGroup.filter((g) => g.WaStatus === 'OPENED').length
  const nLeft = aGroup.length - nSent
  const vCur = aGroup.find((g) => g.WaStatus === 'OPENED' && !aSkip.includes(g.GuestId)) || aGroup.find((g) => g.WaStatus === 'PENDING' && !aSkip.includes(g.GuestId))
  const aSentList = aGuests.filter((g) => g.WaStatus === 'SENT').sort((a, b) => (b.WaSentAt || '').localeCompare(a.WaSentAt || ''))

  const chooseSender = (e) => {
    const iId = Number(e.target.value)
    setSender(iId)
    writeLocal(sSENDER_KEY, String(iId))
    setMode(readModeMap()[iId] || sDefMode)
  }
  const chooseMode = (s) => {
    setMode(s)
    writeLocal(sMODE_KEY, s)
    if (vSender) writeLocal(sMODE_KEY + 'BySender', JSON.stringify({ ...readModeMap(), [vSender.SenderId]: s }))
  }
  const togglePoster = (e) => {
    setPoster(e.target.checked)
    writeLocal(sPOSTER_KEY, e.target.checked ? 'Y' : 'N')
  }
  const openWa = async (vGuest, bMark) => {
    if (bPoster && !(await sendPoster(vGuest))) return
    if (!bPoster || !bIS_MOBILE) openWhatsApp(vContent.Config, vContent.Couples, vGuest, sMode)
    if (bMark) setTimeout(() => setStatus(vGuest, 'OPENED'), 300)
  }
  // true = lanjut. HP: poster + teks dibagikan sekaligus. Laptop: poster disalin dulu, WhatsApp dibuka sesudahnya.
  const sendPoster = async (vGuest) => {
    if (vPost?.iId !== vGuest.GuestId) {
      toast.info('Poster masih disiapkan, coba lagi sebentar.')
      return false
    }
    if (bIS_MOBILE) {
      const vFile = new File([vPost.vBlob], 'Undangan-Pernikahan.jpg', { type: 'image/jpeg' })
      if (!navigator.canShare?.({ files: [vFile] })) {
        toast.error('Browser HP ini tidak bisa membagikan gambar. Pakai Chrome, atau matikan "Sertakan poster".')
        return false
      }
      try {
        await navigator.share({ files: [vFile], text: renderMessage(vContent.Config, vContent.Couples, vGuest) })
        return true
      } catch (e) {
        if (e.name !== 'AbortError') toast.error('Gagal membuka menu Bagikan.')
        return false
      }
    }
    try {
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': vPost.vBlob })])
      toast.success('Poster tersalin. Di WhatsApp: Ctrl+V lalu Enter, kemudian Enter lagi untuk pesan.')
    } catch {
      // browser menolak clipboard gambar -> unduh poster, lampirkan manual
      const vA = document.createElement('a')
      vA.href = URL.createObjectURL(vPost.vBlob)
      vA.download = `Poster-${vGuest.ContactName || 'tamu'}.png`
      vA.click()
      setTimeout(() => URL.revokeObjectURL(vA.href), 5000)
      toast.info('Poster diunduh (clipboard ditolak browser). Lampirkan manual di WhatsApp.')
    }
    return true
  }
  const setLang = async (vGuest, sLang) => {
    const vOut = await act(() => api.put(`/guests/${vGuest.GuestId}/poster-lang`, { posterLang: sLang }), null, false)
    if (vOut) setData(aGuests.map((g) => (g.GuestId === vOut.GuestId ? vOut : g)))
  }
  const setStatus = async (vGuest, sStatus, sOk) => {
    const vOut = await act(() => api.patch(`/sending/${vGuest.GuestId}`, { status: sStatus, senderId: vSender?.SenderId ?? null }), sOk, false)
    if (vOut) setData(aGuests.map((g) => (g.GuestId === vOut.GuestId ? vOut : g)))
  }
  const saveTpl = async (sTpl) => {
    const vCfg = await actContent(() => api.put('/content/config', { waTpl: sTpl }), 'Template disimpan', false)
    if (vCfg) setContent({ ...vContent, Config: vCfg })
  }

  return (
    <>
      <PageHead sTitle="Kirim WhatsApp" sSub="Gratis lewat wa.me, berurutan per kategori. Tamu yang sudah terkirim tidak muncul lagi." />
      {!aSenders.length && <p className="mb-4 rounded-2xl bg-amber-50 p-3 text-sm text-amber-800">Tambahkan nomor WA pengirim dulu di <Link to="/admin/settings" className="font-semibold underline">Sistem</Link>.</p>}
      {!vContent.Config.Domain && <p className="mb-4 rounded-2xl bg-amber-50 p-3 text-sm text-amber-800">Domain undangan belum diisi di <Link to="/admin/content" className="font-semibold underline">Konten</Link>; link di pesan belum benar.</p>}

      <Card sTitle="Antrean per kategori" vIcon={Send}>
        <div className="flex flex-wrap gap-2">
          {[...aCats.map((c) => String(c.CategoryId)), ''].map((c) => {
            const aIn = aGuests.filter((g) => inGroup(g, c))
            const nL = aIn.filter((g) => g.WaStatus !== 'SENT').length
            return (
              <button key={c || 'all'} onClick={() => { setCat(c); setSkip([]) }} className={`flex items-center gap-2 rounded-2xl border px-4 py-2.5 text-sm font-medium ${sCat === c ? 'border-slate-900 bg-slate-900 text-white' : 'border-slate-200 bg-white text-slate-700'}`}>
                {c ? vCatName[c] : 'Semua kategori'}
                <span className={`rounded-full px-2 text-[11px] font-bold ${nL ? 'bg-amber-400 text-slate-950' : 'bg-emerald-500 text-white'}`}>{nL ? `${nL} belum` : '✓'}</span>
              </button>
            )
          })}
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <div>
            <Label>Kirim dari nomor (dicatat per perangkat)</Label>
            <Select value={vSender?.SenderId || ''} onChange={chooseSender}>{aSenders.map((s) => <option key={s.SenderId} value={s.SenderId}>{s.Label} (+{s.WaNo})</option>)}</Select>
          </div>
          <div>
            <Label>Pihak</Label>
            <Select value={sSide} onChange={(e) => { setSide(e.target.value); setSkip([]) }}>
              <option value="">Semua pihak</option>
              <option value="BRIDE">Tamu {sideNick(vContent.Couples, 'BRIDE')}</option>
              <option value="GROOM">Tamu {sideNick(vContent.Couples, 'GROOM')}</option>
            </Select>
          </div>
        </div>
        <div className="mt-3 grid gap-2 sm:grid-cols-[1fr_2fr] sm:items-center">
          <Label className="mb-0">Kirim lewat (diingat per nomor pengirim di perangkat ini)</Label>
          <Segmented aOptions={[['web', 'WhatsApp Web'], ['app', 'Aplikasi WhatsApp'], ...(bCAN_SHARE ? [['share', 'Pilih WA (Bagikan)']] : [])]} sValue={sMode} onChange={chooseMode} />
        </div>
        <p className="mt-1.5 text-[11px] text-slate-400">{{
          web: 'Setiap tamu membuka tab WhatsApp baru (aturan keamanan WhatsApp). Setelah menekan Enter di WhatsApp, tekan Ctrl+W untuk menutup tab itu dan kembali ke sini.',
          app: 'HP, atau laptop yang sudah terpasang WhatsApp Desktop: langsung membuka aplikasi tanpa tab baru. Nomor tamu terisi otomatis, tapi selalu WhatsApp utama.',
          share: 'Untuk WhatsApp ganda (Samsung Dual Messenger): muncul menu Bagikan, pilih WhatsApp yang berikon ganda, lalu cari & pilih kontak tamu (nomor tidak terisi otomatis).',
        }[sMode] || ''}</p>
        <label className="mt-4 flex cursor-pointer items-start gap-2 rounded-2xl bg-slate-50 p-3 text-sm">
          <input type="checkbox" className="mt-0.5 h-4 w-4 accent-blue-600" checked={bPoster} onChange={togglePoster} />
          <span>
            <span className="flex items-center gap-1.5 font-medium text-slate-800"><ImageIcon size={14} />Sertakan poster undangan (gambar)</span>
            <span className="block text-[11px] text-slate-500">{bIS_MOBILE
              ? 'HP: menu Bagikan berisi poster + pesan sebagai keterangan. Pilih WhatsApp, lalu cari kontak tamu (nomor tidak terisi otomatis).'
              : 'Laptop: poster disalin otomatis. Di WhatsApp tekan Ctrl+V → Enter (poster terkirim), lalu Enter lagi (pesan & link).'}</span>
          </span>
        </label>
        <div className="mt-5">
          <div className="flex flex-wrap justify-between gap-2 text-xs text-slate-500">
            <span><b className="text-slate-900">{nSent}/{aGroup.length}</b> terkirim{nOpened > 0 && ` · ${nOpened} perlu konfirmasi`}</span>
            <span>± {Math.max(1, Math.ceil((nLeft * 10) / 60))} menit lagi (±10 detik/tamu)</span>
          </div>
          <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-emerald-500 transition-all" style={{ width: `${aGroup.length ? (nSent / aGroup.length) * 100 : 0}%` }} /></div>
        </div>
      </Card>

      {vCur ? (
        <div className="mt-6 grid gap-6 lg:grid-cols-2 [&>*]:min-w-0">
          <Card sTitle={vCur.WaStatus === 'OPENED' ? 'Sudah terkirim?' : 'Tamu berikutnya'} sSub={vCur.WaStatus === 'OPENED' ? 'WhatsApp sudah dibuka untuk tamu ini. Konfirmasi agar tidak ada yang terlewat.' : `${nLeft} tamu lagi di antrean ini`} vIcon={vCur.WaStatus === 'OPENED' ? AlertTriangle : MessageCircle}>
            <div className="rounded-2xl bg-slate-50 p-4">
              <p className="flex flex-wrap items-center gap-2 text-base font-semibold text-slate-900">{vCur.FullName}{vCur.GuestType === 'GROUP' && <Badge c="blue"><Users size={11} />Grup</Badge>}{vCur.Vip && <Badge c="dark"><Crown size={11} />VIP</Badge>}<Badge>{vCur.Religion === 'MUSLIM' ? 'Muslim' : 'Non-Muslim'}</Badge></p>
              <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-500"><Phone size={12} />{vCur.WaNo ? `+${vCur.WaNo}` : 'Tanpa nomor'} · {vCatName[vCur.CategoryId]} · tamu {sideNick(vContent.Couples, vCur.Side)}</p>
              {vCur.GuestType === 'GROUP' && <p className="mt-2 rounded-xl bg-blue-50 p-2.5 text-xs text-blue-800">Undangan grup: setelah WhatsApp terbuka, <b>pilih grup "{vCur.ContactName}"</b> dari daftar chat, lalu kirim.</p>}
              {sMode === 'share' && vCur.GuestType !== 'GROUP' && <p className="mt-2 rounded-xl bg-amber-50 p-2.5 text-xs text-amber-800">Mode Bagikan: setelah memilih WhatsApp, <b>cari kontak "{vCur.ContactName}"</b> (+{vCur.WaNo}), lalu kirim.</p>}
              <p className="mt-1 text-xs text-slate-500">Dikirim dari: <b>{vSender?.Label || '-'}</b></p>
            </div>
            {vCur.WaStatus === 'OPENED' ? (
              <div className="mt-4 grid gap-2 sm:grid-cols-3">
                <Btn v="green" disabled={bBusy} onClick={() => setStatus(vCur, 'SENT', 'Ditandai terkirim. Lanjut ke tamu berikutnya.')}><CheckCircle2 size={16} />Ya, terkirim</Btn>
                <Btn v="light" onClick={() => openWa(vCur, false)}><RotateCcw size={16} />Buka lagi</Btn>
                <Btn v="soft" onClick={() => setSkip([...aSkip, vCur.GuestId])}><SkipForward size={16} />Nanti dulu</Btn>
              </div>
            ) : (
              <div className="mt-4 grid gap-2 sm:grid-cols-[1fr_auto]">
                <Btn v="green" onClick={() => openWa(vCur, true)}><Send size={16} />Buka WhatsApp &amp; Kirim</Btn>
                <Btn v="soft" onClick={() => setSkip([...aSkip, vCur.GuestId])}><SkipForward size={16} />Lewati</Btn>
              </div>
            )}
            <ol className="mt-4 space-y-1 text-xs text-slate-500">
              {bPoster && !bIS_MOBILE ? (
                <>
                  <li>1. Tekan tombol hijau → poster tersalin & WhatsApp terbuka dengan pesan siap kirim.</li>
                  <li>2. Di WhatsApp: <b>Ctrl+V → Enter</b> (poster), lalu <b>Enter</b> (pesan). Kembali ke sini.</li>
                </>
              ) : (
                <>
                  <li>1. Tekan tombol hijau → {bPoster ? 'menu Bagikan muncul: pilih WhatsApp & kontak tamu.' : 'WhatsApp terbuka dengan pesan siap kirim.'}</li>
                  <li>2. Tekan kirim di WhatsApp, lalu kembali ke halaman ini.</li>
                </>
              )}
              <li>3. Tekan <b>Ya, terkirim</b> → tamu berikutnya muncul.</li>
            </ol>
            {aSkip.length > 0 && <Btn v="light" bSm className="mt-3" onClick={() => setSkip([])}>Kembalikan {aSkip.length} yang dilewati ke antrean</Btn>}
          </Card>
          <Card sTitle="Pratinjau pesan" sSub={vCur.Religion === 'MUSLIM' ? 'Salam Muslim' : `Salam non-Muslim: "${timeGreet()}" (jam WIB saat ini)`}>
            {bPoster && <PosterPanel vContent={vContent} vGuest={vCur} sType={bIS_MOBILE ? 'image/jpeg' : 'image/png'} onReady={setPost} onLang={setLang} bBusy={bBusy} />}
            <Bubble sText={renderMessage(vContent.Config, vContent.Couples, vCur)} />
          </Card>
        </div>
      ) : (
        <div className="mt-6 flex flex-wrap items-center gap-4 rounded-3xl border border-emerald-200 bg-emerald-50 p-6">
          <PartyPopper className="text-emerald-600" size={28} />
          <div className="flex-1">
            <p className="text-base font-semibold text-emerald-900">{sCat ? vCatName[sCat] : 'Semua kategori'} selesai: {nSent}/{aGroup.length} terkirim</p>
            <p className="text-sm text-emerald-800">{aSkip.length ? `${aSkip.length} tamu dilewati masih menunggu.` : 'Tidak ada tamu yang terlewat. Tamu susulan otomatis masuk antrean.'}</p>
          </div>
          {aSkip.length > 0 && <Btn v="light" onClick={() => setSkip([])}>Tampilkan yang dilewati</Btn>}
        </div>
      )}

      <div className="mt-6"><TemplateEditor vContent={vContent} onSave={saveTpl} bBusy={bBusy} /></div>

      <Card className="mt-6" sTitle={`Riwayat terkirim (${aSentList.length})`} sSub="Kirim ulang = kembalikan ke antrean" vIcon={CheckCircle2}>
        <div className="max-h-96 divide-y divide-slate-100 overflow-auto">
          {aSentList.map((g) => (
            <div key={g.GuestId} className="flex items-center justify-between gap-3 py-2.5">
              <div>
                <p className="text-sm font-medium text-slate-900">{g.FullName}</p>
                <p className="text-[11px] text-slate-400">{vCatName[g.CategoryId]} · {aSenders.find((s) => s.SenderId === g.SenderId)?.Label || '-'} · {ago(g.WaSentAt)}</p>
              </div>
              <Btn v="light" bSm onClick={() => setStatus(g, 'PENDING', 'Dikembalikan ke antrean')}><RotateCcw size={12} />Kirim ulang</Btn>
            </div>
          ))}
          {!aSentList.length && <p className="py-4 text-xs text-slate-400">Belum ada.</p>}
        </div>
      </Card>
    </>
  )
}
