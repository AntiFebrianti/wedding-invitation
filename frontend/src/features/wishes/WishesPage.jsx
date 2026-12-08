// =========================
// MYWUDINV007 - UCAPAN: moderasi (sembunyikan / tampilkan / hapus permanen)
// =========================
import { useState } from 'react'
import { Eye, EyeOff, MessageCircle, Trash2 } from 'lucide-react'
import { PageHead } from '../../shared/AppLayout.jsx'
import { ago, vRSVP_TEXT } from '../../shared/format.js'
import { PagerBar, usePaged } from '../../shared/Paged.jsx'
import { Badge, Card, Segmented, Spinner } from '../../shared/ui.jsx'
import { api, useLoad } from '../../shared/useLoad.js'

export default function WishesPage() {
  const { vData: aWishes, bLoading, act } = useLoad('/wishes')
  const [sShow, setShow] = useState('ALL')
  const aList = (aWishes || []).filter((w) => sShow === 'ALL' || (sShow === 'HIDDEN') === w.Hidden)
  const p = usePaged(aList, 15)
  if (bLoading || !aWishes) return <Spinner />
  const nHidden = aWishes.filter((w) => w.Hidden).length

  return (
    <>
      <PageHead sTitle="Ucapan" sSub={`${aWishes.length - nHidden} tampil di undangan · ${nHidden} disembunyikan`} />
      <Card sTitle="Ucapan & doa tamu" vIcon={MessageCircle}>
        <div className="mb-4 max-w-md"><Segmented aOptions={[['ALL', 'Semua'], ['SHOWN', 'Tampil'], ['HIDDEN', 'Disembunyikan']]} sValue={sShow} onChange={setShow} /></div>
        <div className="space-y-2">
          {p.aPage.map((w) => (
            <div key={w.WishId} className={`rounded-2xl border p-4 ${w.Hidden ? 'border-dashed border-slate-300 bg-slate-50 opacity-70' : 'border-slate-200'}`}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-semibold text-slate-900">{w.Name} {w.RsvpStatus && <Badge c={w.RsvpStatus === 'HADIR' ? 'ok' : 'gray'}>{vRSVP_TEXT[w.RsvpStatus]}</Badge>} {w.Hidden && <Badge c="warn">Disembunyikan</Badge>}</p>
                <div className="flex items-center gap-1">
                  <span className="mr-2 text-[11px] text-slate-400">{ago(w.CreatedAt)}</span>
                  <button onClick={() => act(() => api.patch(`/wishes/${w.WishId}`, { hidden: !w.Hidden }), w.Hidden ? 'Ucapan ditampilkan' : 'Ucapan disembunyikan')} className="grid h-8 w-8 place-items-center rounded-lg text-slate-500 hover:bg-slate-100" title={w.Hidden ? 'Tampilkan' : 'Sembunyikan'} aria-label={w.Hidden ? 'Tampilkan' : 'Sembunyikan'}>{w.Hidden ? <Eye size={15} /> : <EyeOff size={15} />}</button>
                  {w.Hidden && <button onClick={() => window.confirm('Hapus permanen ucapan ini?') && act(() => api.del(`/wishes/${w.WishId}`), 'Ucapan dihapus')} className="grid h-8 w-8 place-items-center rounded-lg text-slate-400 hover:bg-red-50 hover:text-red-600" title="Hapus permanen" aria-label="Hapus permanen"><Trash2 size={15} /></button>}
                </div>
              </div>
              <p className="mt-1.5 text-sm text-slate-600">{w.Text}</p>
            </div>
          ))}
          {!aList.length && <p className="py-8 text-center text-sm text-slate-400">Belum ada ucapan.</p>}
        </div>
        <PagerBar p={p} />
      </Card>
    </>
  )
}
