// =========================
// MYWUDINV001 - RINGKASAN: rekap tamu, kiriman WA, RSVP, per kategori & per pihak
// =========================
import { useState } from 'react'
import { CalendarDays, CheckCircle2, Download, Eye, Mail, MessageCircle, UserCheck, Users, Utensils } from 'lucide-react'
import { Link } from 'react-router-dom'
import { PageHead } from '../../shared/AppLayout.jsx'
import { apiDownload } from '../../shared/api.service.js'
import { dateText } from '../../shared/format.js'
import { useToast } from '../../shared/Toast.jsx'
import { Btn, Card, Spinner, sInputCls } from '../../shared/ui.jsx'
import { api, useLoad } from '../../shared/useLoad.js'

function Stat({ vIcon: Icon, sLabel, nValue, sSub, sTone = 'text-slate-900' }) {
  return (
    <div className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm">
      <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
        <Icon size={15} className="text-blue-600" />
        {sLabel}
      </div>
      <p className={`mt-2 text-3xl font-semibold tabular-nums ${sTone}`}>{nValue}</p>
      {sSub && <p className="mt-1 text-xs text-slate-500">{sSub}</p>}
    </div>
  )
}

function Bar({ nValue, nTotal, sColor = 'bg-emerald-500' }) {
  const nPct = nTotal ? Math.round((nValue / nTotal) * 100) : 0
  return (
    <div className="h-2 overflow-hidden rounded-full bg-slate-100" title={`${nPct}%`}>
      <div className={`h-full rounded-full ${sColor}`} style={{ width: `${nPct}%` }} />
    </div>
  )
}

// =========================
// REKAP CATERING
// Belum konfirmasi -> asumsi per jenis undangan (Tanpa / Partner / Keluarga / Grup, bisa diubah di sini)
// Konfirmasi hadir -> jumlah yang diisi tamu; tidak hadir -> 0
// Grup -> maks(jumlah hadir yang sudah dikonfirmasi anggota, perkiraan grup tsb / asumsi default)
// Souvenir -> 1 per undangan perorangan (kecuali tidak hadir) + orang dari grup, + cadangan %
// =========================
function CateringCard({ c, onSaved, onExcel }) {
  const toast = useToast()
  const a = c.Assumption
  const [v, setV] = useState({ asmSingle: a.Single, asmPartner: a.Partner, asmFamily: a.Family, asmGroup: a.Group, souvRsv: c.SouvenirReserve })
  const bDirty = v.asmSingle !== a.Single || v.asmPartner !== a.Partner || v.asmFamily !== a.Family || v.asmGroup !== a.Group || v.souvRsv !== c.SouvenirReserve
  const save = async () => {
    try {
      await api.put('/content/config', v)
      toast.success('Asumsi disimpan')
      onSaved()
    } catch (e) {
      toast.error(e.message)
    }
  }
  const aBox = [
    ['Jumlah undangan', c.Invitations, `${c.Persons} perorangan · ${c.Groups} grup`, 'text-slate-900'],
    ['Sudah konfirmasi hadir', `${c.ConfirmedPax} org`, 'angka asli dari tamu', 'text-blue-700'],
    ['Tidak hadir', c.Declined, 'konfirmasi tidak hadir', 'text-red-600'],
    ['Belum konfirmasi', c.Pending, `undangan · asumsi ±${c.PendingPax} org${c.Groups ? ' + grup' : ''}`, 'text-amber-700'],
  ]
  const aAsm = [['asmSingle', 'Tanpa pendamping'], ['asmPartner', 'Partner'], ['asmFamily', 'Keluarga'], ['asmGroup', 'Grup (default)']]
  return (
    <Card className="mt-6" sTitle="Rekap untuk catering" sSub="Yang sudah konfirmasi memakai angka asli; yang belum memakai asumsi di bawah" vIcon={Utensils}
      vRight={<Btn v="light" bSm onClick={onExcel}><Download size={14} />Excel</Btn>}>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {aBox.map(([sLabel, vVal, sSub, sTone]) => (
          <div key={sLabel} className="rounded-2xl bg-slate-50 p-4">
            <span className="text-xs text-slate-500">{sLabel}</span>
            <b className={`mt-1 block text-2xl tabular-nums ${sTone}`}>{vVal}</b>
            <span className="text-[11px] text-slate-400">{sSub}</span>
          </div>
        ))}
        <div className="rounded-2xl bg-slate-900 p-4 text-white">
          <span className="text-xs text-slate-300">Perkiraan total hadir</span>
          <b className="mt-1 block text-3xl tabular-nums">± {c.EstimatedPax}</b>
          <span className="text-[11px] text-slate-400">orang, belum termasuk cadangan</span>
        </div>
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-amber-50 p-4">
        <div>
          <span className="text-xs text-amber-800">Perkiraan souvenir</span>
          <b className="block text-2xl tabular-nums text-amber-900">{c.Souvenir} pcs</b>
          <span className="text-[11px] text-amber-700">{c.SouvenirBase} (1 per undangan perorangan + orang dari grup) + cadangan {c.SouvenirReserve}%</span>
        </div>
        <label className="text-xs text-amber-800">
          Cadangan souvenir
          <span className="mt-1 flex items-center gap-1">
            <input type="number" min={0} max={50} value={v.souvRsv} onChange={(e) => setV({ ...v, souvRsv: Number(e.target.value) || 0 })} className={sInputCls + ' w-20 text-center'} />
            %
          </span>
        </label>
      </div>
      <div className="mt-4 rounded-2xl border border-slate-200 p-4">
        <p className="mb-2 text-xs font-medium text-slate-600">Asumsi orang untuk undangan yang belum konfirmasi</p>
        <div className="flex flex-wrap items-end gap-3">
          {aAsm.map(([sKey, sLabel]) => (
            <label key={sKey} className="text-xs text-slate-500">
              {sLabel}
              <input type="number" min={0} max={sKey === 'asmGroup' ? 500 : 20} value={v[sKey]} onChange={(e) => setV({ ...v, [sKey]: Number(e.target.value) || 0 })}
                className={sInputCls + ' mt-1 w-24 text-center'} />
            </label>
          ))}
          <span className="pb-3 text-xs text-slate-500">orang</span>
          <Btn v="dark" bSm disabled={!bDirty} onClick={save}>Simpan</Btn>
        </div>
        <p className="mt-2 text-[11px] text-slate-400">Grup dihitung sebesar perkiraan grup tersebut (diisi saat tambah grup; kosong = default di atas) sampai konfirmasi anggotanya melebihi angka itu. Tambahkan cadangan sesuai saran vendor catering.</p>
      </div>
    </Card>
  )
}

export default function OverviewPage() {
  const toast = useToast()
  const { vData: v, bLoading, reload } = useLoad('/overview')
  if (bLoading || !v) return <Spinner />
  const a = v.All
  const download = (sWhat) => apiDownload(`/export/${sWhat}`).catch((e) => toast.error(e.message))

  return (
    <>
      <PageHead
        sTitle="Ringkasan"
        sSub={`${dateText(v.Event.EventDate)}${v.Event.VenueName ? ' · ' + v.Event.VenueName : ''}`}
        vRight={
          <Btn v="light" bSm onClick={() => download('guests')}>
            <Download size={14} />
            Rekap Excel
          </Btn>
        }
      />
      {v.Event.Archived && <p className="mb-5 rounded-2xl bg-blue-50 p-4 text-sm text-blue-800">Mode arsip aktif: undangan masih bisa dibuka, RSVP ditutup.</p>}
      {!v.Event.EventDate && (
        <p className="mb-5 rounded-2xl bg-amber-50 p-4 text-sm text-amber-800">
          Tanggal acara belum diisi. Undangan menampilkan "Tanggal segera diumumkan". <Link to="/admin/content" className="font-semibold underline">Atur di Konten</Link>
        </p>
      )}

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat vIcon={Users} sLabel="Total tamu" nValue={a.Total} sSub={`${a.Vip} VIP${a.Groups ? ` · ${a.Groups} grup (${a.GroupResp} konfirmasi)` : ''}`} />
        <Stat vIcon={Mail} sLabel="WA terkirim" nValue={`${a.WaSent}/${a.WaTotal}`} sSub={`${a.WaOpened ? `${a.WaOpened} perlu konfirmasi` : `${a.WaPending} belum dikirim`}${a.PrintTotal ? ` · ${a.Printed}/${a.PrintTotal} dicetak` : ''}`} sTone="text-emerald-600" />
        <Stat vIcon={Eye} sLabel="Link dibuka tamu" nValue={a.InvOpened} sSub={`${a.Total - a.InvOpened} belum membuka`} />
        <Stat vIcon={UserCheck} sLabel="Akan hadir" nValue={a.PaxAttend} sSub={`${a.RsvpAttend} tamu · ${a.RsvpDecline} tidak hadir · ${a.RsvpNone} belum`} sTone="text-blue-600" />
      </div>

      <CateringCard key={JSON.stringify(v.Catering.Assumption) + v.Catering.SouvenirReserve} c={v.Catering} onSaved={reload} onExcel={() => download('guests')} />

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <Card sTitle="Per kategori" sSub="Kiriman WA & konfirmasi kehadiran" vIcon={CheckCircle2}>
          <div className="space-y-4">
            {v.ByCategory.map((c) => (
              <div key={c.CategoryId}>
                <div className="mb-1.5 flex flex-wrap items-baseline justify-between gap-2 text-sm">
                  <b className="text-slate-900">{c.Name}</b>
                  <span className="text-xs text-slate-500">
                    {c.WaSent}/{c.WaTotal} terkirim · {c.RsvpAttend} hadir ({c.PaxAttend} orang)
                  </span>
                </div>
                <Bar nValue={c.WaSent} nTotal={c.WaTotal} />
              </div>
            ))}
            {!v.ByCategory.length && <p className="text-xs text-slate-400">Belum ada kategori.</p>}
          </div>
        </Card>
        <div className="space-y-6">
          <Card sTitle="Per pihak" vIcon={Users}>
            <div className="space-y-3">
              {v.BySide.map((s) => (
                <div key={s.Side} className="rounded-2xl bg-slate-50 p-4">
                  <p className="text-sm font-semibold text-slate-900">Tamu {s.Side === 'BRIDE' ? 'mempelai wanita' : 'mempelai pria'}</p>
                  <p className="mt-1 text-xs text-slate-500">
                    {s.Total} tamu · {s.WaSent} terkirim · {s.RsvpAttend} hadir ({s.PaxAttend} orang)
                  </p>
                </div>
              ))}
            </div>
          </Card>
          <Card sTitle="Langkah berikutnya" vIcon={CalendarDays}>
            <ul className="space-y-2 text-sm text-slate-600">
              {a.WaPending > 0 && <li>• <Link to="/admin/sending" className="font-medium text-blue-600">Kirim WA</Link> ke {a.WaPending} tamu yang belum dikirim.</li>}
              {a.WaOpened > 0 && <li>• Konfirmasi {a.WaOpened} pesan yang sudah dibuka tetapi belum ditandai terkirim.</li>}
              <li className="flex items-center gap-1.5">
                <MessageCircle size={14} className="text-blue-600" />
                {v.Wishes} ucapan tampil di undangan. <Link to="/admin/wishes" className="font-medium text-blue-600">Moderasi</Link>
              </li>
            </ul>
          </Card>
        </div>
      </div>
    </>
  )
}
