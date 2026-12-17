// =========================
// MYWUDINV010 - ALBUM TAMU (admin): buka/tutup unggah, tampilkan album, link Google Drive, QR meja, moderasi foto
// Foto disembunyikan -> hilang dari album tamu; hapus permanen (file Cloudinary ikut dihapus) hanya untuk yang tersembunyi.
// Kartu QR meja (foto berdua + QR, A5) dan unduhan ZIP dimuat terpisah saat tombolnya ditekan.
// =========================
import { useEffect, useState } from 'react'
import { Camera, CloudOff, Copy, Download, Eye, EyeOff, FileArchive, Printer, QrCode, Save, Trash2 } from 'lucide-react'
import { PageHead } from '../../shared/AppLayout.jsx'
import { copyText } from '../../shared/copy.js'
import { ago } from '../../shared/format.js'
import { PagerBar, usePaged } from '../../shared/Paged.jsx'
import { useToast } from '../../shared/Toast.jsx'
import { Badge, Btn, Card, Field, Input, Segmented, Spinner } from '../../shared/ui.jsx'
import { api, useLoad } from '../../shared/useLoad.js'
import AlbumLightbox from './AlbumLightbox.jsx'
import { original, thumb } from './albumUpload.js'

const vLABEL = { KELUARGA: 'Keluarga', TEMAN: 'Teman' }
// Ukuran kartu QR (nilai = ukuran di albumCard.js; modul cetak baru dimuat saat tombol ditekan)
const aSIZES = [['A6x4', 'Kartu meja A6 · 4 per A4'], ['A5x2', 'Kartu A5 · 2 per A4'], ['A4', 'Poster A4'], ['A3', 'Poster A3 (percetakan)']]
const vSIZE_TIP = {
  A6x4: 'Untuk meja tamu: cetak di art carton 260 gsm, potong jadi 4, pasang di standing akrilik A6.',
  A5x2: 'Kartu lebih besar untuk meja prasmanan / meja penerima tamu. Potong jadi 2.',
  A4: 'Poster A4 untuk ditempel (dinding, pohon, papan). Printer rumah biasa.',
  A3: 'Poster A3 tanpa margin, bawa file ke percetakan. Bisa diperbesar sampai A2 tanpa pecah.',
}
const vSTATE = { SOON: 'nonaktif (menunggu H+1)', OPEN: 'aktif', CLOSED: 'ditutup' }
const mb = (n) => `${((n || 0) / 1048576).toFixed(1)} MB`

function albumLink(sDomain) {
  const sHost = (sDomain || '').replace(/^https?:\/\//, '').replace(/\/+$/, '')
  return `${sHost ? `https://${sHost}` : window.location.origin}/album`
}

function SettingsCard({ vAlbum, onSave }) {
  const [vUrl, setUrl] = useState({ kel: vAlbum.Urls.KELUARGA || '', tmn: vAlbum.Urls.TEMAN || '' })
  return (
    <Card sTitle="Pengaturan album" sSub="Tamu dari link undangan otomatis masuk folder sesuai kategori (nama kategori berisi 'Keluarga' → Keluarga, lainnya → Teman). Tamu dari QR meja memilih sendiri." vIcon={Camera}>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field sLabel="Unggah foto oleh tamu" sHint="Buka saat acara; tutup setelah selesai (mis. H+1).">
          <Segmented aOptions={[[true, 'Dibuka'], [false, 'Ditutup']]} sValue={vAlbum.Upload} onChange={(b) => onSave({ albumUpload: b })} />
        </Field>
        <Field sLabel="Album terlihat di aplikasi" sHint="Mati = tamu hanya bisa mengunggah (dan melihat link Google Drive bila diisi).">
          <Segmented aOptions={[[true, 'Tampil'], [false, 'Sembunyi']]} sValue={vAlbum.View} onChange={(b) => onSave({ albumView: b })} />
        </Field>
        <Field sLabel="Foto berbingkai" sHint="Tombol 'Buat Foto Berbingkai' untuk tamu: template Koran, Minimalis, Elegan (1–3 foto, portrait/landscape). Matikan bila membebani di hari H.">
          <Segmented aOptions={[[true, 'Aktif'], [false, 'Mati']]} sValue={vAlbum.Frame} onChange={(b) => onSave({ albumFrame: b })} />
        </Field>
        <Field sLabel="Link Google Drive · Keluarga" sHint="Akses folder: Siapa saja yang memiliki link → Pelihat."><Input value={vUrl.kel} onChange={(e) => setUrl({ ...vUrl, kel: e.target.value })} placeholder="https://drive.google.com/drive/folders/…" /></Field>
        <Field sLabel="Link Google Drive · Teman" sHint="Kosong = tombol Drive tidak ditampilkan."><Input value={vUrl.tmn} onChange={(e) => setUrl({ ...vUrl, tmn: e.target.value })} placeholder="https://drive.google.com/drive/folders/…" /></Field>
      </div>
      <div className="mt-5 max-w-xl"><Field sLabel="Tombol Google Drive untuk tamu" sHint={`Saat ini: ${vSTATE[vAlbum.DriveState]}. Otomatis = aktif H+1 s/d H+30 (tanggal acara wajib diisi); sebelum itu tampil nonaktif dengan keterangan. Setelah ditutup, link yang sudah disimpan tamu tetap bisa dibuka: ubah akses folder ke 'Dibatasi' bila perlu.`}>
        <Segmented aOptions={[['AUTO', 'Otomatis'], ['OPEN', 'Buka sekarang'], ['CLOSED', 'Tutup']]} sValue={vAlbum.DriveMode} onChange={(s) => onSave({ albumDrive: s })} />
      </Field></div>
      <div className="mt-3 flex justify-end"><Btn v="dark" bSm onClick={() => onSave({ albumKelUrl: vUrl.kel.trim(), albumTmnUrl: vUrl.tmn.trim() }, 'Link Drive disimpan')}><Save size={14} />Simpan link</Btn></div>
    </Card>
  )
}

// Kartu QR meja: pratinjau + unduh PNG (A5) / PDF (A4 isi 2 kartu, ada tanda potong)
function CardCard({ vCard, sDomain }) {
  const toast = useToast()
  const [sPreview, setPreview] = useState('')
  const [sBusy, setBusy] = useState('')
  const [sSize, setSize] = useState('A6x4')
  const sLink = albumLink(sDomain)
  useEffect(() => {
    let bAlive = true
    import('./albumCard.js')
      .then(async (m) => {
        const { vImg, vFocus } = await m.cardPhoto(vCard.Photo)
        const c = await m.renderAlbumCard({ vCard, sLink, vImg, vFocus, nWidth: 520 })
        if (bAlive) setPreview(c.toDataURL('image/jpeg', 0.85))
      })
      .catch(() => bAlive && setPreview(''))
    return () => { bAlive = false }
  }, [vCard, sLink])
  const run = async (sKind) => {
    setBusy(sKind)
    try {
      const m = await import('./albumCard.js')
      await (sKind === 'pdf' ? m.downloadCardPdf(vCard, sLink, sSize) : m.downloadCardPng(vCard, sLink, sSize))
    } catch (e) {
      toast.error(e.message || 'Gagal membuat kartu')
    } finally {
      setBusy('')
    }
  }
  return (
    <Card sTitle="Kartu QR meja tamu" sSub="Foto berdua diambil dari 'Foto poster' (menu Undangan Cetak); bila kosong, foto sampul pertama. Tamu scan → langsung ke halaman unggah foto." vIcon={QrCode}>
      <div className="flex flex-wrap items-start gap-5">
        <div className="w-44 shrink-0 overflow-hidden rounded-xl border border-slate-200 bg-slate-50 shadow-sm">
          {sPreview ? <img src={sPreview} alt="Pratinjau kartu QR" className="w-full" /> : <div className="grid aspect-[1240/1748] place-items-center text-[11px] text-slate-400">Menyiapkan…</div>}
        </div>
        <div className="min-w-0 flex-1 basis-56 space-y-3">
          <p className="break-all text-xs text-slate-500">{sLink}</p>
          {!sDomain && <p className="text-[11px] text-amber-600">Domain undangan belum diisi (Konten & Media): QR memakai alamat halaman ini.</p>}
          <div className="flex flex-wrap gap-2">
            <select value={sSize} onChange={(e) => setSize(e.target.value)} className="min-h-[36px] rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-medium text-slate-700" aria-label="Ukuran cetak">
              {aSIZES.map(([k, sL]) => <option key={k} value={k}>{sL}</option>)}
            </select>
            <Btn v="dark" bSm disabled={!!sBusy} onClick={() => run('pdf')}><Printer size={14} />{sBusy === 'pdf' ? 'Membuat…' : 'Unduh PDF'}</Btn>
            <Btn v="soft" bSm disabled={!!sBusy} onClick={() => run('png')}><Download size={14} />{sBusy === 'png' ? 'Membuat…' : (sSize === 'A3' ? 'Unduh JPG' : 'Unduh PNG')}</Btn>
            <Btn v="soft" bSm onClick={() => copyText(sLink, toast, 'Link album')}><Copy size={14} />Salin link</Btn>
          </div>
          <p className="text-[11px] text-slate-400">{vSIZE_TIP[sSize]}</p>
        </div>
      </div>
    </Card>
  )
}

export default function AlbumAdminPage() {
  const { vData: v, bLoading, act, reload } = useLoad('/album')
  const toast = useToast()
  const [sShow, setShow] = useState('KELUARGA')
  const [sZip, setZip] = useState('')
  const [nLb, setLb] = useState(null)
  const aAll = v?.Photos || []
  const aList = aAll.filter((x) => (sShow === 'HIDDEN' ? x.Hidden : !x.Hidden && x.Group === sShow))
  const p = usePaged(aList, 24)
  if (bLoading || !v) return <Spinner />

  const saveCfg = async (vBody, sOk = 'Pengaturan album disimpan') => {
    if (await act(() => api.put('/content/config', vBody), sOk, false)) reload()
  }
  const nShown = aAll.filter((x) => !x.Hidden)
  const count = (g) => nShown.filter((x) => x.Group === g).length
  const nBytes = aAll.reduce((n, x) => n + (x.Bytes || 0), 0)
  const toggleHide = (x) => act(() => api.patch(`/album/${x.PhotoId}`, { hidden: !x.Hidden }), x.Hidden ? 'Foto ditampilkan' : 'Foto disembunyikan')
  const removeHidden = (x) => window.confirm('Hapus permanen foto ini? File di Cloudinary ikut dihapus.') && act(() => api.del(`/album/${x.PhotoId}`), 'Foto dihapus')
  const purge = async () => {
    if (window.prompt(`Semua ${aAll.length} foto album akan dihapus PERMANEN dari Cloudinary & database.\nPastikan ZIP sudah diunggah ke Google Drive.\n\nKetik HAPUS untuk lanjut:`) !== 'HAPUS') return
    await act(() => api.post('/album/purge', { confirm: 'HAPUS' }), 'Album di Cloudinary dikosongkan')
  }
  const zip = async () => {
    const sGroup = sShow
    setZip('Menyiapkan…')
    try {
      const { downloadAlbumZip } = await import('./albumZip.js')
      const r = await downloadAlbumZip(aList, sGroup, (n, nAll) => setZip(`${n}/${nAll} foto…`))
      if (r) toast[r.nFail ? 'error' : 'success'](`ZIP ${vLABEL[sGroup]}: ${r.nOk} foto${r.nParts > 1 ? ` dalam ${r.nParts} file` : ''}${r.nFail ? `, ${r.nFail} gagal (unduh ulang nanti)` : ''}`)
    } catch (e) {
      toast.error(e.message || 'ZIP gagal dibuat')
    } finally {
      setZip('')
    }
  }

  return (
    <>
      <PageHead sTitle="Album Tamu" sSub={`${nShown.length} foto tampil · ${aAll.length - nShown.length} disembunyikan · ±${mb(nBytes)} di Cloudinary`} />
      <div className="space-y-6">
        <SettingsCard key={JSON.stringify(v.Album.Urls)} vAlbum={v.Album} onSave={saveCfg} />
        <CardCard vCard={v.Card} sDomain={v.Domain} />
        <Card sTitle="Foto dari tamu" sSub="Sembunyikan foto yang tidak pantas; hapus permanen bila perlu. Setelah acara: Unduh ZIP per folder, lalu unggah isinya ke Google Drive." vIcon={Eye}
          vRight={<div className="flex flex-wrap gap-2">
            {sShow !== 'HIDDEN' && <Btn v="dark" bSm disabled={!!sZip || !aList.length} onClick={zip}><FileArchive size={14} />{sZip || `Unduh ZIP ${vLABEL[sShow]}`}</Btn>}
            <Btn v="soft" bSm onClick={reload}>Muat ulang</Btn>
          </div>}>
          <div className="mb-4 max-w-md"><Segmented aOptions={[['KELUARGA', `Keluarga (${count('KELUARGA')})`], ['TEMAN', `Teman (${count('TEMAN')})`], ['HIDDEN', 'Disembunyikan']]} sValue={sShow} onChange={(s) => { setShow(s); setLb(null) }} /></div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
            {p.aPage.map((x) => (
              <div key={x.PhotoId} className={`overflow-hidden rounded-2xl border ${x.Hidden ? 'border-dashed border-slate-300 opacity-70' : 'border-slate-200'}`}>
                <button onClick={() => setLb(aList.indexOf(x))} className="block w-full" aria-label="Buka foto"><img src={thumb(x.Url, 360)} alt="" loading="lazy" className="aspect-square w-full bg-slate-100 object-cover" /></button>
                <div className="p-2">
                  <p className="truncate text-xs font-medium text-slate-800">{x.Name || 'Tanpa nama'}</p>
                  <p className="text-[10px] text-slate-400">{ago(x.CreatedAt)} · {mb(x.Bytes)}{x.Hidden && <> · <Badge c="warn">{vLABEL[x.Group]}</Badge></>}</p>
                  <div className="mt-1.5 flex items-center gap-1">
                    <button onClick={() => toggleHide(x)} className="grid h-8 w-8 place-items-center rounded-lg text-slate-500 hover:bg-slate-100" title={x.Hidden ? 'Tampilkan' : 'Sembunyikan'} aria-label={x.Hidden ? 'Tampilkan' : 'Sembunyikan'}>{x.Hidden ? <Eye size={15} /> : <EyeOff size={15} />}</button>
                    <a href={original(x.Url)} className="grid h-8 w-8 place-items-center rounded-lg text-slate-500 hover:bg-slate-100" title="Unduh asli" aria-label="Unduh asli"><Download size={15} /></a>
                    {x.Hidden && <button onClick={() => removeHidden(x)} className="grid h-8 w-8 place-items-center rounded-lg text-slate-400 hover:bg-red-50 hover:text-red-600" title="Hapus permanen" aria-label="Hapus permanen"><Trash2 size={15} /></button>}
                  </div>
                </div>
              </div>
            ))}
          </div>
          {!aList.length && <p className="py-8 text-center text-sm text-slate-400">Belum ada foto.</p>}
          <PagerBar p={p} />
          {nLb !== null && aList[nLb] && (
            <AlbumLightbox aPhotos={aList} nIndex={nLb} onIndex={setLb} onClose={() => setLb(null)}
              sCaption={`${aList[nLb].Name || 'Tanpa nama'} · ${ago(aList[nLb].CreatedAt)} · ${mb(aList[nLb].Bytes)} · `}
              renderActions={(x) => (
                <>
                  <button onClick={() => { setLb(null); toggleHide(x) }} className="inline-flex items-center gap-2 rounded-full bg-white/15 px-4 py-2.5 text-xs font-semibold text-white hover:bg-white/25">{x.Hidden ? <Eye size={15} /> : <EyeOff size={15} />}{x.Hidden ? 'Tampilkan' : 'Sembunyikan'}</button>
                  <a href={original(x.Url)} className="inline-flex items-center gap-2 rounded-full bg-sky-500 px-4 py-2.5 text-xs font-semibold text-white"><Download size={15} />Unduh asli</a>
                  {x.Hidden && <button onClick={() => { setLb(null); removeHidden(x) }} aria-label="Hapus permanen" title="Hapus permanen" className="grid h-10 w-10 place-items-center rounded-full bg-white/15 text-white hover:bg-red-500/80"><Trash2 size={16} /></button>}
                </>
              )} />
          )}
        </Card>
        <Card sTitle="Kosongkan Cloudinary" sSub="Unduh ZIP TIDAK menghapus apa pun. Setelah ZIP Keluarga & Teman sudah diunggah ke Google Drive, kosongkan album di sini agar kuota Cloudinary kembali untuk undangan." vIcon={CloudOff}>
          <div className="flex flex-wrap items-center gap-3">
            <Btn v="danger" bSm disabled={v.Album.Upload || v.Album.View || !aAll.length} onClick={purge}><Trash2 size={14} />Hapus semua foto album dari Cloudinary</Btn>
            {(v.Album.Upload || v.Album.View) && <p className="text-[11px] text-amber-600">Tutup unggah foto dan sembunyikan album di aplikasi dulu.</p>}
          </div>
        </Card>
      </div>
    </>
  )
}
