// =========================
// FOTO POSTER: unggah sekali, bisa diganti kapan saja, atur titik fokus
// Foto diolah otomatis saat poster digambar (sepia, kontras, butiran, bingkai). Foto asli tidak diubah.
// =========================
import { useState } from 'react'
import { Camera, Upload } from 'lucide-react'
import FocusPicker, { FocusButton } from '../../shared/FocusPicker.jsx'
import { cdn, focusStyle, readFocus, uploadMedia } from '../../shared/media.js'
import { useToast } from '../../shared/Toast.jsx'
import { Card } from '../../shared/ui.jsx'

const aPOSTER_FRAME = [['Bingkai poster', 'aspect-[16/9] w-40']]

export default function PosterPhotoCard({ sUrl, onSave }) {
  const toast = useToast()
  const [bUp, setUp] = useState(false)
  const [bFocus, setFocus] = useState(false)
  const [sWarn, setWarn] = useState('')

  const onPick = async (e) => {
    const vFile = e.target.files?.[0]
    e.target.value = ''
    if (!vFile) return
    setUp(true)
    try {
      const vDim = await imageSize(vFile)
      setWarn(vDim && Math.max(vDim.w, vDim.h) < 1600 ? `Foto hanya ${vDim.w}×${vDim.h} px, bisa pecah saat dicetak. Pakai file asli dari galeri/kamera, bukan kiriman WhatsApp.` : '')
      const sNew = await uploadMedia(vFile, 'photo', 2400)
      await onSave({ posterPhoto: sNew }, 'Foto poster disimpan')
    } catch (vError) {
      toast.error(vError.message)
    }
    setUp(false)
  }

  return (
    <Card sTitle="Foto poster" sSub="Foto berdua, mendatar (landscape), minimal 2000 px. Diolah otomatis jadi sepia vintage." vIcon={Camera}
      vRight={
        <label className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium ${bUp ? 'cursor-not-allowed bg-slate-100 text-slate-400' : 'cursor-pointer bg-blue-600 text-white hover:bg-blue-700'}`}>
          <Upload size={14} />{bUp ? 'Mengunggah…' : sUrl ? 'Ganti foto' : 'Unggah foto'}
          <input type="file" accept="image/*" className="hidden" disabled={bUp} onChange={onPick} />
        </label>
      }>
      {sUrl ? (
        <div className="relative w-full max-w-md">
          <img src={cdn(sUrl, 900)} alt="Foto poster" className="aspect-[16/9] w-full rounded-2xl object-cover ring-1 ring-slate-200" style={focusStyle(sUrl)} />
          <span className="absolute left-2 top-2"><FocusButton bSet={readFocus(sUrl).bSet} onClick={() => setFocus(true)} /></span>
        </div>
      ) : (
        <p className="rounded-xl bg-amber-50 p-3 text-xs text-amber-800">Belum ada foto. Poster tetap bisa dicoba, bagian foto berisi tulisan pengganti.</p>
      )}
      {sWarn && <p className="mt-3 rounded-xl bg-amber-50 p-3 text-xs text-amber-800">{sWarn}</p>}
      <p className="mt-3 text-xs text-slate-500">Tips: wajah berdua di tengah, latar polos, cahaya cukup. Tombol titik fokus (kiri atas) untuk mengatur bagian yang terlihat.</p>
      {bFocus && (
        <FocusPicker sUrl={sUrl} aFrames={aPOSTER_FRAME} onClose={() => setFocus(false)}
          onSave={(sNew) => onSave({ posterPhoto: sNew }, 'Titik fokus disimpan')} />
      )}
    </Card>
  )
}

function imageSize(vFile) {
  return new Promise((fnOk) => {
    const sUrl = URL.createObjectURL(vFile)
    const vImg = new Image()
    vImg.onload = () => { fnOk({ w: vImg.naturalWidth, h: vImg.naturalHeight }); URL.revokeObjectURL(sUrl) }
    vImg.onerror = () => { fnOk(null); URL.revokeObjectURL(sUrl) }
    vImg.src = sUrl
  })
}
