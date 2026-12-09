// =========================
// ATUR TITIK FOKUS FOTO
// Ketuk/klik bagian yang harus selalu terlihat (biasanya wajah). Pratinjau menunjukkan hasil
// di bingkai sampul (9:16), potret mempelai (3:4) dan galeri (1:1). Foto asli tidak diubah.
// =========================
import { useState } from 'react'
import { Crosshair, RotateCcw, Save } from 'lucide-react'
import { baseUrl, cdn, readFocus, withFocus } from './media.js'
import { Btn, Modal } from './ui.jsx'

const aFRAMES = [['Sampul / latar', 'aspect-[9/16] w-20'], ['Potret mempelai', 'aspect-[3/4] w-24'], ['Galeri', 'aspect-square w-24']]

export function FocusButton({ onClick, bSet }) {
  return (
    <button type="button" onClick={onClick} aria-label="Atur titik fokus" title="Atur bagian yang terlihat"
      className={`grid h-7 w-7 place-items-center rounded-full shadow ${bSet ? 'bg-blue-600 text-white' : 'bg-white/90 text-slate-700'}`}>
      <Crosshair size={13} />
    </button>
  )
}

export default function FocusPicker({ sUrl, onSave, onClose, aFrames = aFRAMES }) {
  const vInit = readFocus(sUrl)
  const [vF, setF] = useState({ nX: vInit.nX, nY: vInit.nY })
  const [bBusy, setBusy] = useState(false)
  const sImg = cdn(baseUrl(sUrl), 900)
  const vPos = { objectPosition: `${vF.nX}% ${vF.nY}%` }

  const pick = (e) => {
    const r = e.currentTarget.getBoundingClientRect()
    setF({ nX: Math.round(((e.clientX - r.left) / r.width) * 100), nY: Math.round(((e.clientY - r.top) / r.height) * 100) })
  }
  const save = async (vFocus) => {
    setBusy(true)
    try {
      await onSave(withFocus(sUrl, vFocus))
      onClose()
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal sTitle="Atur bagian yang terlihat" onClose={onClose} bWide>
      <p className="mb-3 text-sm text-slate-600">Ketuk bagian foto yang harus selalu terlihat, biasanya <b>wajah</b>. Semua bingkai di undangan akan memusatkan ke titik ini.</p>
      <div className="grid gap-5 sm:grid-cols-[1fr_auto]">
        <div className="relative mx-auto w-fit cursor-crosshair select-none" onClick={pick}>
          <img src={sImg} alt="" draggable={false} className="max-h-[55vh] w-auto rounded-2xl ring-1 ring-slate-200" />
          <span className="pointer-events-none absolute h-7 w-7 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-white bg-blue-600/40 shadow-[0_0_0_2px_rgba(37,99,235,.9)]"
            style={{ left: `${vF.nX}%`, top: `${vF.nY}%` }} />
        </div>
        <div className="flex flex-wrap items-end justify-center gap-3 sm:flex-col sm:items-center sm:justify-start">
          {aFrames.map(([sLabel, sCls]) => (
            <figure key={sLabel} className="text-center">
              <img src={sImg} alt="" className={`${sCls} rounded-xl object-cover ring-1 ring-slate-200`} style={vPos} />
              <figcaption className="mt-1 text-[10px] text-slate-500">{sLabel}</figcaption>
            </figure>
          ))}
        </div>
      </div>
      <div className="mt-5 flex flex-wrap justify-end gap-2">
        {vInit.bSet && <Btn v="light" disabled={bBusy} onClick={() => save(null)}><RotateCcw size={15} />Kembali otomatis</Btn>}
        <Btn v="dark" disabled={bBusy} onClick={() => save(vF)}><Save size={15} />{bBusy ? 'Menyimpan…' : 'Simpan'}</Btn>
      </div>
    </Modal>
  )
}
