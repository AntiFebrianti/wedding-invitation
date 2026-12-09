// =========================
// DATA MEMPELAI: nama, urutan anak, orang tua, Instagram (logo saja di undangan), foto potret
// =========================
import { useState } from 'react'
import { Heart, Save, Upload } from 'lucide-react'
import FocusPicker from '../../shared/FocusPicker.jsx'
import { focusStyle, readFocus, uploadMedia } from '../../shared/media.js'
import { useToast } from '../../shared/Toast.jsx'
import { Btn, Card, Field, Input, Select } from '../../shared/ui.jsx'

const aORDER = ['Pertama', 'Kedua', 'Ketiga', 'Keempat', 'Kelima', 'Bungsu', 'Tunggal']

export default function CoupleCard({ sSide, vCouple, onSave, bBusy }) {
  const toast = useToast()
  const bBride = sSide === 'BRIDE'
  const sPrefix = bBride ? 'Putri' : 'Putra'
  const [v, setV] = useState(() => ({
    nickName: vCouple.NickName, fullName: vCouple.FullName, childOrder: vCouple.ChildOrder || `${sPrefix} Pertama`,
    fatherName: vCouple.FatherName, motherName: vCouple.MotherName, igUrl: vCouple.IgUrl, photoUrl: vCouple.PhotoUrl,
  }))
  const [bUp, setUp] = useState(false)
  const [bFocus, setFocusOpen] = useState(false)
  const set = (k) => (e) => setV({ ...v, [k]: e.target.value })

  const onPhoto = async (e) => {
    const vFile = e.target.files?.[0]
    e.target.value = ''
    if (!vFile) return
    setUp(true)
    try {
      const sUrl = await uploadMedia(vFile, 'photo', 1200)
      setV({ ...v, photoUrl: sUrl })
      onSave(sSide, { photoUrl: sUrl })
    } catch (vError) {
      toast.error(vError.message)
    } finally {
      setUp(false)
    }
  }

  return (
    <Card sTitle={bBride ? 'Mempelai wanita' : 'Mempelai pria'} vIcon={Heart}
      vRight={<Btn v="dark" bSm disabled={bBusy} onClick={() => onSave(sSide, v)}><Save size={14} />Simpan</Btn>}>
      <div className="mb-4 flex items-center gap-4">
        {v.photoUrl ? <img src={v.photoUrl} alt="" className="h-28 w-[84px] rounded-2xl object-cover ring-1 ring-slate-200" style={focusStyle(v.photoUrl)} /> : <div className="grid h-28 w-[84px] place-items-center rounded-2xl bg-slate-100 text-[10px] text-slate-400">Foto contoh</div>}
        <div className="space-y-2">
          <label className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium ${bUp ? 'bg-slate-100 text-slate-400' : 'bg-blue-600 text-white hover:bg-blue-700'}`}>
            <Upload size={14} />{bUp ? 'Mengunggah…' : 'Unggah foto potret'}
            <input type="file" accept="image/*" className="hidden" onChange={onPhoto} disabled={bUp} />
          </label>
          {v.photoUrl && <button onClick={() => setFocusOpen(true)} className="block text-xs font-medium text-blue-700 hover:underline">{readFocus(v.photoUrl).bSet ? 'Ubah bagian yang terlihat' : 'Atur bagian yang terlihat'}</button>}
          {v.photoUrl && <button onClick={() => { setV({ ...v, photoUrl: '' }); onSave(sSide, { photoUrl: '' }) }} className="block text-xs text-red-600 hover:underline">Pakai foto contoh</button>}
          <p className="text-[11px] text-slate-400">Rasio 3:4 (potret) paling pas.</p>
        </div>
      </div>
      {bFocus && (
        <FocusPicker sUrl={v.photoUrl} onClose={() => setFocusOpen(false)}
          onSave={async (sNew) => { setV({ ...v, photoUrl: sNew }); await onSave(sSide, { photoUrl: sNew }) }} />
      )}
      <div className="grid gap-3 sm:grid-cols-2">
        <Field sLabel="Nama panggilan"><Input value={v.nickName} onChange={set('nickName')} maxLength={30} /></Field>
        <Field sLabel="Nama lengkap & gelar"><Input value={v.fullName} onChange={set('fullName')} maxLength={120} /></Field>
        <Field sLabel="Anak ke-">
          <Select value={v.childOrder} onChange={set('childOrder')}>{aORDER.map((s) => <option key={s} value={`${sPrefix} ${s}`}>{sPrefix} {s}</option>)}</Select>
        </Field>
        <Field sLabel="Instagram" sHint="Username atau link; di undangan hanya logo"><Input value={v.igUrl} onChange={set('igUrl')} placeholder="@username" /></Field>
        <Field sLabel="Nama ayah"><Input value={v.fatherName} onChange={set('fatherName')} maxLength={80} /></Field>
        <Field sLabel="Nama ibu"><Input value={v.motherName} onChange={set('motherName')} maxLength={80} /></Field>
      </div>
    </Card>
  )
}
