// =========================
// ISIAN RSVP UNDANGAN GRUP (modal): siapa saja yang mengisi, hadir/tidak, jumlah orang; hapus isian palsu
// =========================
import { Trash2 } from 'lucide-react'
import { ago, vRSVP_TEXT } from '../../shared/format.js'
import { useToast } from '../../shared/Toast.jsx'
import { Badge, Modal, Spinner } from '../../shared/ui.jsx'
import { api, useLoad } from '../../shared/useLoad.js'

export default function GroupResponses({ vGuest, onClose, onChanged }) {
  const toast = useToast()
  const { vData: aResp, setData, bLoading } = useLoad(`/guests/${vGuest.GuestId}/responses`)
  const remove = async (r) => {
    if (!window.confirm(`Hapus konfirmasi dari "${r.Name}"?`)) return
    try {
      setData(await api.del(`/guests/responses/${r.RespId}`))
      toast.success('Konfirmasi dihapus')
      onChanged()
    } catch (e) {
      toast.error(e.message)
    }
  }
  const aList = aResp || []
  const nAttend = aList.filter((r) => r.Status === 'HADIR')
  return (
    <Modal sTitle={`RSVP ${vGuest.FullName}`} onClose={onClose}>
      {bLoading ? <Spinner /> : (
        <>
          <p className="mb-3 text-sm text-slate-600">
            {aList.length} dari kuota {vGuest.MaxResp} konfirmasi · <b className="text-slate-900">{nAttend.length} hadir ({nAttend.reduce((n, r) => n + r.Pax, 0)} orang)</b> · {aList.length - nAttend.length} tidak hadir
          </p>
          <div className="max-h-[55vh] divide-y divide-slate-100 overflow-auto rounded-2xl border border-slate-200">
            {aList.map((r) => (
              <div key={r.RespId} className="flex items-center gap-3 p-3">
                <div className="flex-1">
                  <p className="text-sm font-medium text-slate-900">{r.Name}</p>
                  <p className="text-[11px] text-slate-400">{ago(r.At)}</p>
                </div>
                <Badge c={r.Status !== 'HADIR' ? 'gray' : r.Pax > 4 ? 'warn' : 'ok'}>{vRSVP_TEXT[r.Status]}{r.Status === 'HADIR' ? ` · ${r.Pax} orang` : ''}</Badge>
                <button onClick={() => remove(r)} className="grid h-8 w-8 place-items-center rounded-lg text-slate-400 hover:bg-red-50 hover:text-red-600" aria-label={`Hapus konfirmasi ${r.Name}`}><Trash2 size={15} /></button>
              </div>
            ))}
            {!aList.length && <p className="p-6 text-center text-sm text-slate-400">Belum ada anggota grup yang konfirmasi.</p>}
          </div>
        </>
      )}
    </Modal>
  )
}
