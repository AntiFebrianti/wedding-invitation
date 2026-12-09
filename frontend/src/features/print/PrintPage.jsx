// =========================
// MYWUDINV009 - UNDANGAN CETAK: foto poster, rekap kebutuhan cetak, daftar tamu cetak, pratinjau, unduh PDF
// Tamu masuk daftar bila "Ikut dicetak" (tamu perorangan tanpa WA otomatis ikut).
// Bahasa poster per tamu: EN (WANTED) / ID (formal). Link di QR = link undangan pribadi tamu / grup.
// Tamu VIP mendapat stempel VIP di poster (bisa dimatikan; pilihan disimpan di browser ini).
// =========================
import { useEffect, useMemo, useState } from 'react'
import { CheckCircle2, Crown, Download, Eye, FileText, Printer, Search } from 'lucide-react'
import { PageHead } from '../../shared/AppLayout.jsx'
import { Badge, Btn, Card, Modal, Segmented, Spinner, sInputCls } from '../../shared/ui.jsx'
import { api, useLoad } from '../../shared/useLoad.js'
import PosterPhotoCard from './PosterPhotoCard.jsx'
import { usePoster } from './usePoster.js'

const vPAPER = { A5x2: 'A5 (2 per A4)', A4: 'A4 penuh' }
const nSheets = (n, sPaper) => (sPaper === 'A5x2' ? Math.ceil(n / 2) : n)
const sVIP_KEY = 'mud.posterVipStamp'
const readVip = () => { try { return localStorage.getItem(sVIP_KEY) !== 'N' } catch { return true } }

export default function PrintPage() {
  const { vData: aGuests, setData, bLoading, bBusy, act } = useLoad('/guests')
  const { vData: vContent, setData: setContent, act: actContent } = useLoad('/content')
  const [bVipStamp, setVipStamp] = useState(readVip)
  const vPoster = usePoster(vContent, bVipStamp)
  const [sTab, setTab] = useState('TODO')
  const [sQuery, setQuery] = useState('')
  const [aSel, setSel] = useState([])
  const [sPaper, setPaper] = useState('A5x2')
  const [vPreview, setPreview] = useState(null)   // tamu yang sedang dipratinjau
  const [sPreviewImg, setPreviewImg] = useState('')
  const [vProg, setProg] = useState(null)         // { n, nTotal } saat membuat PDF
  const [aDone, setDone] = useState(null)         // id tamu yang baru diunduh -> tanya tandai sudah dicetak

  const aPrint = useMemo(() => (aGuests || []).filter((g) => g.Print), [aGuests])
  const aShown = useMemo(() => {
    const q = sQuery.trim().toLowerCase()
    return aPrint.filter((g) => (sTab === 'ALL' || (sTab === 'DONE') === !!g.PrintedAt) && (!q || `${g.FullName} ${g.ContactName}`.toLowerCase().includes(q)))
  }, [aPrint, sTab, sQuery])

  const vFirst = vPreview || aShown[0] || aPrint[0] || null
  const { bReady, render } = vPoster
  useEffect(() => {
    if (!bReady) return
    let bAlive = true
    render(vFirst || { FullName: 'Nama Tamu', GuestId: 1 }, vFirst?.PosterLang, 620).then((c) => { if (bAlive) setPreviewImg(c.toDataURL('image/jpeg', 0.85)) })
    return () => { bAlive = false }
  }, [bReady, render, vFirst])

  if (bLoading || !aGuests || !vContent) return <Spinner />

  const nTotal = aPrint.length
  const nDone = aPrint.filter((g) => g.PrintedAt).length
  const nTodo = nTotal - nDone
  const nEn = aPrint.filter((g) => g.PosterLang !== 'ID').length
  const nVip = aPrint.filter((g) => g.Vip).length
  const toggleVip = (e) => { setVipStamp(e.target.checked); try { localStorage.setItem(sVIP_KEY, e.target.checked ? 'Y' : 'N') } catch { /* mode privat */ } }
  const nSpare = (n) => Math.ceil(n * 1.1)
  const aSelGuests = aPrint.filter((g) => aSel.includes(g.GuestId))

  const toggle = (iId) => setSel(aSel.includes(iId) ? aSel.filter((x) => x !== iId) : [...aSel, iId])
  const bAll = aShown.length > 0 && aShown.every((g) => aSel.includes(g.GuestId))
  const toggleAll = () => setSel(bAll ? aSel.filter((x) => !aShown.some((g) => g.GuestId === x)) : [...new Set([...aSel, ...aShown.map((g) => g.GuestId)])])

  const saveConfig = async (vBody, sOk) => {
    const vOut = await actContent(() => api.put('/content/config', vBody), sOk, false)
    if (vOut) setContent({ ...vContent, Config: vOut })
  }
  const patchGuests = (aOut) => setData(aGuests.map((g) => aOut.find((o) => o.GuestId === g.GuestId) || g))
  const setLang = async (g, sLang) => {
    const vOut = await act(() => api.put(`/guests/${g.GuestId}/poster-lang`, { posterLang: sLang }), null, false)
    if (vOut) { patchGuests([vOut]); if (vPreview?.GuestId === g.GuestId) setPreview(vOut) }
  }
  const markPrinted = async (aIds, bPrinted) => {
    const vOut = await act(() => api.post('/guests/printed', { ids: aIds, printed: bPrinted }), bPrinted ? 'Ditandai sudah dicetak' : 'Dikembalikan ke belum dicetak', false)
    if (vOut !== undefined) {
      const sNow = bPrinted ? new Date().toISOString() : null
      setData(aGuests.map((g) => (aIds.includes(g.GuestId) ? { ...g, PrintedAt: sNow } : g)))
      setSel([])
    }
  }

  const download = async () => {
    const aItems = aSelGuests
    setProg({ n: 0, nTotal: aItems.length })
    try {
      const { buildPosterPdf } = await import('./posterPdf.js')
      const vPdf = await buildPosterPdf(aItems, sPaper, (g, nPx) => render(g, g.PosterLang, nPx), (n, nT) => setProg({ n, nTotal: nT }))
      vPdf.save(`Undangan-Cetak-${aItems.length}-tamu-${sPaper}.pdf`)
      setDone(aItems.filter((g) => !g.PrintedAt).map((g) => g.GuestId))
    } catch (vError) {
      window.alert(`PDF gagal dibuat: ${vError.message}`)
    }
    setProg(null)
  }

  return (
    <>
      <PageHead sTitle="Undangan Cetak" sSub={`${nTotal} tamu cetak · ${nDone} sudah dicetak · ${nTodo} belum`} />
      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="min-w-0 space-y-6">
          <div className="grid gap-6 xl:grid-cols-2 [&>*]:min-w-0">
            <PosterPhotoCard sUrl={vContent.Config.PosterPhoto} onSave={saveConfig} />
            <Card sTitle="Rekap cetak" sSub="Kertas & amplop untuk yang belum dicetak" vIcon={FileText}>
              <div className="grid grid-cols-3 gap-2 text-center">
                <Stat sLabel="Total" n={nTotal} /><Stat sLabel="Sudah" n={nDone} /><Stat sLabel="Belum" n={nTodo} />
              </div>
              <p className="mt-3 text-xs text-slate-500">Bahasa poster: <b className="text-slate-800">{nEn}</b> Inggris · <b className="text-slate-800">{nTotal - nEn}</b> Indonesia · <b className="text-slate-800">{nVip}</b> VIP</p>
              <table className="mt-3 w-full text-xs">
                <thead className="text-slate-500"><tr><th className="py-1 text-left font-medium">Ukuran</th><th className="text-right font-medium">Kertas A4</th><th className="text-right font-medium">+10% cadangan</th></tr></thead>
                <tbody className="divide-y divide-slate-100">
                  {Object.entries(vPAPER).map(([k, s]) => (
                    <tr key={k} className={k === sPaper ? 'font-semibold text-slate-900' : 'text-slate-600'}>
                      <td className="py-1.5">{s}</td><td className="text-right">{nSheets(nTodo, k)}</td><td className="text-right">{nSpare(nSheets(nTodo, k))}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="mt-3 text-xs text-slate-500">Amplop: <b className="text-slate-800">{nSpare(nTodo)}</b> ({sPaper === 'A5x2' ? 'ukuran C5 / 16×23 cm' : 'ukuran C4 / 23×32 cm, atau lipat dua ke C5'}). Kertas: art carton / photo paper matte 210–230 gsm.</p>
            </Card>
          </div>

          <Card sTitle="Daftar tamu cetak" sSub="Atur lewat Tamu & Kontak: centang 'Ikut dicetak' atau kosongkan nomor WA" vIcon={Printer}>
            <div className="grid gap-2 sm:grid-cols-[minmax(0,300px)_1fr]">
              <Segmented aOptions={[['TODO', `Belum (${nTodo})`], ['DONE', `Sudah (${nDone})`], ['ALL', 'Semua']]} sValue={sTab} onChange={(s) => { setTab(s); setSel([]) }} />
              <div className="relative">
                <Search size={16} className="absolute left-3 top-3.5 text-slate-400" />
                <input className={sInputCls + ' pl-9'} placeholder="Cari nama" value={sQuery} onChange={(e) => setQuery(e.target.value)} />
              </div>
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-2 rounded-2xl bg-slate-50 p-3 text-sm">
              <span className="text-xs text-slate-500">Ukuran</span>
              <div className="w-64 max-w-full"><Segmented aOptions={Object.entries(vPAPER)} sValue={sPaper} onChange={setPaper} /></div>
              <label className="flex cursor-pointer items-center gap-2 text-xs text-slate-600">
                <input type="checkbox" className="h-4 w-4 accent-blue-600" checked={bVipStamp} onChange={toggleVip} />Stempel VIP
              </label>
              <Btn v="dark" className="ml-auto" disabled={!aSel.length || !vPoster.bReady || !!vProg} onClick={download}>
                <Download size={15} />{vProg ? `Membuat ${vProg.n}/${vProg.nTotal}…` : `Unduh PDF (${aSel.length})`}
              </Btn>
              {aSel.length > 0 && sTab !== 'TODO' && <Btn v="light" disabled={bBusy} onClick={() => markPrinted(aSel.filter((i) => aPrint.find((g) => g.GuestId === i)?.PrintedAt), false)}>Tandai belum</Btn>}
              {aSel.length > 0 && sTab !== 'DONE' && <Btn v="light" disabled={bBusy} onClick={() => markPrinted(aSel, true)}><CheckCircle2 size={15} />Tandai sudah</Btn>}
            </div>
            {vPoster.sState === 'error' && <p className="mt-3 rounded-xl bg-red-50 p-3 text-xs text-red-700">{vPoster.sErr}. Coba muat ulang halaman.</p>}
            {!vContent.Config.Domain && <p className="mt-3 rounded-xl bg-amber-50 p-3 text-xs text-amber-800">Domain undangan belum diisi (menu Konten), QR belum mengarah ke link yang benar.</p>}

            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[440px] text-left text-sm">
                <thead className="border-b border-slate-200 text-xs text-slate-500">
                  <tr>
                    <th className="w-10 p-2.5"><input type="checkbox" className="h-4 w-4 accent-blue-600" checked={bAll} onChange={toggleAll} aria-label="Pilih semua" /></th>
                    <th className="p-2.5">Nama di poster</th><th className="p-2.5">Bahasa</th><th className="p-2.5">Status</th><th className="p-2.5 text-right">Lihat</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {aShown.map((g) => (
                    <tr key={g.GuestId} className={vFirst?.GuestId === g.GuestId ? 'bg-blue-50/60' : ''}>
                      <td className="p-2.5"><input type="checkbox" className="h-4 w-4 accent-blue-600" checked={aSel.includes(g.GuestId)} onChange={() => toggle(g.GuestId)} aria-label={`Pilih ${g.FullName}`} /></td>
                      <td className="p-2.5">
                        <p className="flex items-center gap-1.5 font-medium text-slate-900">{g.FullName}{g.Vip && <Badge c="dark"><Crown size={10} />VIP</Badge>}</p>
                        <p className="text-[11px] text-slate-400">{g.GuestType === 'GROUP' ? 'Grup' : g.WaNo ? 'Juga dikirim WA' : 'Tanpa WA'}</p>
                      </td>
                      <td className="p-2.5">
                        <select className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs" value={g.PosterLang} disabled={bBusy} onChange={(e) => setLang(g, e.target.value)} aria-label="Bahasa poster">
                          <option value="EN">Inggris</option><option value="ID">Indonesia</option>
                        </select>
                      </td>
                      <td className="p-2.5">{g.PrintedAt ? <Badge c="ok">Sudah dicetak</Badge> : <Badge>Belum</Badge>}</td>
                      <td className="p-2.5 text-right">
                        <button onClick={() => setPreview(g)} className="inline-grid h-8 w-8 place-items-center rounded-lg text-slate-500 hover:bg-slate-100" aria-label="Pratinjau poster" title="Pratinjau"><Eye size={15} /></button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {!aShown.length && <p className="py-10 text-center text-sm text-slate-400">{nTotal ? 'Tidak ada tamu di tab ini.' : 'Belum ada tamu cetak.'}</p>}
            </div>
          </Card>
        </div>

        <Card sTitle="Pratinjau poster" sSub={vFirst ? `${vFirst.FullName} · ${vFirst.PosterLang === 'ID' ? 'Indonesia' : 'Inggris'}` : 'Contoh'} vIcon={Eye} className="h-fit lg:sticky lg:top-6">
          {sPreviewImg ? <img src={sPreviewImg} alt="Pratinjau poster" className="w-full rounded-xl shadow ring-1 ring-slate-200" /> : <div className="grid aspect-[1240/1748] place-items-center rounded-xl bg-slate-100 text-xs text-slate-400">{vPoster.sState === 'error' ? 'Gagal memuat' : 'Menyiapkan poster…'}</div>}
          <p className="mt-3 text-xs text-slate-500">Cetak 1 lembar dulu sebagai uji: cek warna foto & coba pindai QR dengan 2–3 HP berbeda.</p>
        </Card>
      </div>

      {aDone && (
        <Modal sTitle="PDF sudah diunduh" onClose={() => setDone(null)}>
          <p className="text-sm text-slate-600">{aDone.length ? `Tandai ${aDone.length} tamu sudah dicetak? Pilih nanti saja bila belum benar-benar dicetak.` : 'Semua tamu di PDF ini sudah bertanda dicetak.'}</p>
          <div className="mt-5 flex justify-end gap-2">
            <Btn v="light" onClick={() => setDone(null)}>Nanti saja</Btn>
            {aDone.length > 0 && <Btn v="dark" disabled={bBusy} onClick={async () => { await markPrinted(aDone, true); setDone(null) }}><CheckCircle2 size={15} />Tandai sudah dicetak</Btn>}
          </div>
        </Modal>
      )}
    </>
  )
}

const Stat = ({ sLabel, n }) => (
  <div className="rounded-2xl bg-slate-50 p-3"><p className="text-xl font-semibold text-slate-900">{n}</p><p className="text-[11px] text-slate-500">{sLabel}</p></div>
)
