// =========================
// KAPASITAS & PERFORMA (MYWUDINV008)
// MongoDB Atlas (batas 512 MB / cluster) & Cloudinary (kredit bulanan) + waktu respons.
// Data diambil hanya saat tombol "Cek sekarang" ditekan (Admin API Cloudinary dibatasi per jam).
// =========================
import { useState } from 'react'
import { Activity, Cloud, Database, RefreshCw } from 'lucide-react'
import { ago } from '../../shared/format.js'
import { useToast } from '../../shared/Toast.jsx'
import { Btn, Card } from '../../shared/ui.jsx'
import { api } from '../../shared/useLoad.js'

const nWARN = 70
const nDANGER = 90

function tone(nPct) {
  if (nPct == null) return ['bg-slate-300', 'text-slate-500']
  if (nPct >= nDANGER) return ['bg-red-500', 'text-red-600']
  if (nPct >= nWARN) return ['bg-amber-500', 'text-amber-700']
  return ['bg-emerald-500', 'text-emerald-700']
}

function msTone(nMs, nOk, nSlow) {
  if (nMs <= nOk) return 'text-emerald-700'
  return nMs <= nSlow ? 'text-amber-700' : 'text-red-600'
}

function Bar({ nPct, sLabel, sSub }) {
  const [sBar, sText] = tone(nPct)
  return (
    <div>
      <div className="flex justify-between text-xs">
        <span className="text-slate-600">{sLabel}</span>
        <b className={sText}>{nPct == null ? '-' : `${nPct}%`}</b>
      </div>
      <div className="mt-1 h-2 rounded-full bg-slate-100">
        <div className={`h-2 rounded-full ${sBar}`} style={{ width: `${Math.min(100, nPct || 0)}%` }} />
      </div>
      <p className="mt-1 text-[11px] text-slate-400">{sSub}</p>
    </div>
  )
}

function Stat({ sLabel, vVal, sSub, sTone = 'text-slate-900' }) {
  return (
    <div className="rounded-2xl bg-slate-50 p-3">
      <span className="text-[11px] text-slate-500">{sLabel}</span>
      <b className={`block text-lg tabular-nums ${sTone}`}>{vVal}</b>
      {sSub && <span className="text-[11px] text-slate-400">{sSub}</span>}
    </div>
  )
}

function DbPart({ d }) {
  if (d.Status !== 'connected') return <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{d.Message}</p>
  return (
    <>
      <Bar nPct={d.UsedPct} sLabel={`Kapasitas cluster (${d.ClusterMb} / ${d.LimitMb} MB)`}
        sSub={`Batas gratis 512 MB dipakai bersama semua database di cluster: ${d.Databases.map((x) => `${x.Name} ${x.SizeMb} MB`).join(' · ') || '-'}`} />
      <div className="mt-3 grid grid-cols-3 gap-2">
        <Stat sLabel="Ping database" vVal={`${d.PingMs} ms`} sSub={`rata-rata ${d.PingAvgMs} ms`} sTone={msTone(d.PingMs, 50, 150)} />
        <Stat sLabel={`Ukuran ${d.Db}`} vVal={`${d.ThisDbMb} MB`} sSub={`data ${d.DataMb} · index ${d.IndexMb}`} />
        <Stat sLabel="Total dokumen" vVal={d.Objects} />
      </div>
      <div className="mt-3 max-h-56 overflow-auto rounded-2xl border border-slate-100">
        <table className="w-full text-xs">
          <thead className="sticky top-0 bg-slate-50 text-slate-500">
            <tr><th className="p-2 text-left">Data</th><th className="p-2 text-right">Dokumen</th><th className="p-2 text-right">Ukuran</th></tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {d.Collections.map((c) => (
              <tr key={c.Collection}>
                <td className="p-2 text-slate-700">{c.Name}</td>
                <td className="p-2 text-right tabular-nums">{c.Docs}</td>
                <td className="p-2 text-right tabular-nums text-slate-500">{c.SizeMb == null ? '-' : `${c.SizeMb} MB`}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  )
}

function CloudPart({ c }) {
  if (c.Status !== 'ok') return <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-800">{c.Message}</p>
  return (
    <>
      <Bar nPct={c.UsedPct} sLabel={`Kredit bulan ini (${c.CreditsUsed ?? '-'} / ${c.CreditsLimit ?? '-'})`}
        sSub={`Paket ${c.Plan || '-'} · 1 kredit ≈ 1 GB penyimpanan atau 1 GB bandwidth atau 1.000 transformasi · data Cloudinary diperbarui ${c.LastUpdated || '-'}`} />
      <div className="mt-3 grid grid-cols-2 gap-2">
        <Stat sLabel="Penyimpanan" vVal={`${c.StorageMb} MB`} sSub={`${c.Files ?? 0} file`} />
        <Stat sLabel="Bandwidth bulan ini" vVal={`${c.BandwidthMb} MB`} sSub="dibuka tamu" />
        <Stat sLabel="Transformasi" vVal={c.Transformations ?? 0} sSub={`${c.DerivedFiles ?? 0} turunan`} />
        <Stat sLabel="Respons Cloudinary" vVal={`${c.LatencyMs} ms`} sTone={msTone(c.LatencyMs, 800, 2000)} />
      </div>
    </>
  )
}

export default function MonitorCard() {
  const toast = useToast()
  const [v, setV] = useState(null)
  const [bBusy, setBusy] = useState(false)
  const check = async () => {
    setBusy(true)
    const nStart = performance.now()
    try {
      const vData = await api.get('/settings/monitor')
      setV({ ...vData, nRoundMs: Math.round(performance.now() - nStart) })
    } catch (e) {
      toast.error(e.message)
    } finally {
      setBusy(false)
    }
  }
  const s = v?.Server
  return (
    <Card className="lg:col-span-2" sTitle="Kapasitas & performa" vIcon={Activity}
      sSub="MongoDB Atlas (gratis 512 MB) & Cloudinary (kredit bulanan). Hijau < 70%, kuning 70–90%, merah > 90%."
      vRight={<Btn v="light" bSm onClick={check} disabled={bBusy}><RefreshCw size={14} className={bBusy ? 'animate-spin' : ''} />{bBusy ? 'Memeriksa…' : 'Cek sekarang'}</Btn>}>
      {!v ? (
        <p className="text-sm text-slate-500">Tekan <b>Cek sekarang</b> untuk melihat kondisi database & penyimpanan foto/musik.</p>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            <Stat sLabel="Respons total (dari browser)" vVal={`${v.nRoundMs} ms`} sTone={msTone(v.nRoundMs, 1500, 4000)} />
            <Stat sLabel="Proses di server" vVal={`${s.ServerMs} ms`} />
            <Stat sLabel="Server" vVal={s.Region} sSub={s.Env} />
            <Stat sLabel="Server menyala sejak" vVal={ago(s.InstanceStart)} sSub="baru menyala = akses pertama lebih lambat" />
          </div>
          <div className="mt-5 grid gap-6 lg:grid-cols-2">
            <div>
              <h4 className="mb-2 flex items-center gap-2 text-sm font-semibold text-slate-900"><Database size={15} />MongoDB Atlas</h4>
              <DbPart d={v.Db} />
            </div>
            <div>
              <h4 className="mb-2 flex items-center gap-2 text-sm font-semibold text-slate-900"><Cloud size={15} />Cloudinary</h4>
              <CloudPart c={v.Cloud} />
            </div>
          </div>
          <p className="mt-3 text-[11px] text-slate-400">Dicek {ago(v.CheckedAt)}. Angka ini kondisi saat dicek (bukan riwayat).</p>
        </>
      )}
    </Card>
  )
}
