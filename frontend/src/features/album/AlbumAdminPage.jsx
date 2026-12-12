// =========================
// MYWUDINV010 - ALBUM TAMU (admin): buka/tutup unggah, tampilkan album, link Google Drive, QR meja, moderasi foto
// Foto disembunyikan -> hilang dari album tamu; hapus permanen (file Cloudinary ikut dihapus) hanya untuk yang tersembunyi.
// =========================
import { useEffect, useState } from 'react'
import { Camera, Copy, Download, Eye, EyeOff, QrCode, Save, Trash2 } from 'lucide-react'
import QRCode from 'qrcode'
import { PageHead } from '../../shared/AppLayout.jsx'
import { copyText } from '../../shared/copy.js'
import { ago } from '../../shared/format.js'
import { PagerBar, usePaged } from '../../shared/Paged.jsx'
import { useToast } from '../../shared/Toast.jsx'
import { Badge, Btn, Card, Field, Input, Segmented, Spinner } from '../../shared/ui.jsx'
import { api, useLoad } from '../../shared/useLoad.js'
import { original, thumb } from './albumUpload.js'

const vLABEL = { KELUARGA: 'Keluarga', TEMAN: 'Teman' }
const mb = (n) => `${((n || 0) / 1048576).toFixed(1)} MB`

function albumLink(sDomain) {
  const sHost = (sDomain || '').replace(/^https?:\/\//, '').replace(/\/+$/, '')
  return `${sHost ? `https://${sHost}` : window.location.origin}/album`
}

function SettingsCard({ vAlbum, sDomain, onSave }) {
  const toast = useToast()
  const [vUrl, setUrl] = useState({ kel: vAlbum.Urls.KELUARGA || '', tmn: vAlbum.Urls.TEMAN || '' })
  const [sQr, setQr] = useState('')
  const sLink = albumLink(sDomain)
  useEffect(() => {
    QRCode.toDataURL(sLink, { errorCorrectionLevel: 'M', margin: 2, width: 720 }).then(setQr).catch(() => setQr(''))
  }, [sLink])
  return (
    <Card sTitle="Pengaturan album" sSub="Tamu dari link undangan otomatis masuk folder sesuai kategori (nama kategori berisi 'Keluarga' → Keluarga, lainnya → Teman). Tamu dari QR meja memilih sendiri." vIcon={Camera}>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field sLabel="Unggah foto oleh tamu" sHint="Buka saat acara; tutup setelah selesai (mis. H+1).">
          <Segmented aOptions={[[true, 'Dibuka'], [false, 'Ditutup']]} sValue={vAlbum.Upload} onChange={(b) => onSave({ albumUpload: b })} />
        </Field>
        <Field sLabel="Album terlihat di aplikasi" sHint="Mati = tamu hanya bisa mengunggah (dan melihat link Google Drive bila diisi).">
          <Segmented aOptions={[[true, 'Tampil'], [false, 'Sembunyi']]} sValue={vAlbum.View} onChange={(b) => onSave({ albumView: b })} />
        </Field>
        <Field sLabel="Link Google Drive · Keluarga" sHint="Akses folder: Siapa saja yang memiliki link → Pelihat."><Input value={vUrl.kel} onChange={(e) => setUrl({ ...vUrl, kel: e.target.value })} placeholder="https://drive.google.com/drive/folders/…" /></Field>
        <Field sLabel="Link Google Drive · Teman" sHint="Kosong = tombol Drive tidak ditampilkan."><Input value={vUrl.tmn} onChange={(e) => setUrl({ ...vUrl, tmn: e.target.value })} placeholder="https://drive.google.com/drive/folders/…" /></Field>
      </div>
      <div className="mt-3 flex justify-end"><Btn v="dark" bSm onClick={() => onSave({ albumKelUrl: vUrl.kel.trim(), albumTmnUrl: vUrl.tmn.trim() }, 'Link Drive disimpan')}><Save size={14} />Simpan link</Btn></div>
      <div className="mt-5 flex flex-wrap items-center gap-4 rounded-2xl bg-slate-50 p-4">
        {sQr && <img src={sQr} alt="QR album" className="h-28 w-28 rounded-lg border border-slate-200 bg-white" />}
        <div className="min-w-0 flex-1 basis-56 space-y-2">
          <p className="flex items-center gap-2 text-sm font-semibold text-slate-800"><QrCode size={16} />QR untuk meja tamu</p>
          <p className="break-all text-xs text-slate-500">{sLink}</p>
          {!sDomain && <p className="text-[11px] text-amber-600">Domain undangan belum diisi (Konten & Media): QR memakai alamat halaman ini.</p>}
          <div className="flex flex-wrap gap-2">
            <Btn v="soft" bSm onClick={() => copyText(sLink, toast, 'Link album')}><Copy size={14} />Salin link</Btn>
            {sQr && <a href={sQr} download="qr-album-tamu.png" className="inline-flex min-h-[36px] items-center gap-2 rounded-xl bg-slate-100 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-200"><Download size={14} />Unduh QR (PNG)</a>}
          </div>
        </div>
      </div>
    </Card>
  )
}

export default function AlbumAdminPage() {
  const { vData: v, bLoading, act, reload } = useLoad('/album')
  const [sShow, setShow] = useState('KELUARGA')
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

  return (
    <>
      <PageHead sTitle="Album Tamu" sSub={`${nShown.length} foto tampil · ${aAll.length - nShown.length} disembunyikan · ±${mb(nBytes)} di Cloudinary`} />
      <div className="space-y-6">
        <SettingsCard key={JSON.stringify(v.Album.Urls)} vAlbum={v.Album} sDomain={v.Domain} onSave={saveCfg} />
        <Card sTitle="Foto dari tamu" sSub="Sembunyikan foto yang tidak pantas; hapus permanen bila perlu. Arsip ke Google Drive: jalankan scripts/download_album.py setelah acara." vIcon={Eye}
          vRight={<Btn v="soft" bSm onClick={reload}>Muat ulang</Btn>}>
          <div className="mb-4 max-w-md"><Segmented aOptions={[['KELUARGA', `Keluarga (${count('KELUARGA')})`], ['TEMAN', `Teman (${count('TEMAN')})`], ['HIDDEN', 'Disembunyikan']]} sValue={sShow} onChange={setShow} /></div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
            {p.aPage.map((x) => (
              <div key={x.PhotoId} className={`overflow-hidden rounded-2xl border ${x.Hidden ? 'border-dashed border-slate-300 opacity-70' : 'border-slate-200'}`}>
                <a href={thumb(x.Url, 1600)} target="_blank" rel="noopener noreferrer"><img src={thumb(x.Url, 360)} alt="" loading="lazy" className="aspect-square w-full bg-slate-100 object-cover" /></a>
                <div className="p-2">
                  <p className="truncate text-xs font-medium text-slate-800">{x.Name || 'Tanpa nama'}</p>
                  <p className="text-[10px] text-slate-400">{ago(x.CreatedAt)} · {mb(x.Bytes)}{x.Hidden && <> · <Badge c="warn">{vLABEL[x.Group]}</Badge></>}</p>
                  <div className="mt-1.5 flex items-center gap-1">
                    <button onClick={() => act(() => api.patch(`/album/${x.PhotoId}`, { hidden: !x.Hidden }), x.Hidden ? 'Foto ditampilkan' : 'Foto disembunyikan')} className="grid h-8 w-8 place-items-center rounded-lg text-slate-500 hover:bg-slate-100" title={x.Hidden ? 'Tampilkan' : 'Sembunyikan'} aria-label={x.Hidden ? 'Tampilkan' : 'Sembunyikan'}>{x.Hidden ? <Eye size={15} /> : <EyeOff size={15} />}</button>
                    <a href={original(x.Url)} className="grid h-8 w-8 place-items-center rounded-lg text-slate-500 hover:bg-slate-100" title="Unduh asli" aria-label="Unduh asli"><Download size={15} /></a>
                    {x.Hidden && <button onClick={() => window.confirm('Hapus permanen foto ini? File di Cloudinary ikut dihapus.') && act(() => api.del(`/album/${x.PhotoId}`), 'Foto dihapus')} className="grid h-8 w-8 place-items-center rounded-lg text-slate-400 hover:bg-red-50 hover:text-red-600" title="Hapus permanen" aria-label="Hapus permanen"><Trash2 size={15} /></button>}
                  </div>
                </div>
              </div>
            ))}
          </div>
          {!aList.length && <p className="py-8 text-center text-sm text-slate-400">Belum ada foto.</p>}
          <PagerBar p={p} />
        </Card>
      </div>
    </>
  )
}
