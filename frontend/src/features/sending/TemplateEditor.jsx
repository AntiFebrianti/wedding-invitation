// =========================
// EDITOR TEMPLATE PESAN WA + pratinjau tamu Muslim & non-Muslim
// =========================
import { useRef, useState } from 'react'
import { FileText, RotateCcw, Save } from 'lucide-react'
import { renderMessage, timeGreet } from '../../shared/format.js'
import { Btn, Card, sInputCls } from '../../shared/ui.jsx'

const aVARS = ['salam_pembuka', 'nama_tamu', 'nama_mempelai', 'tanggal', 'link_undangan', 'salam_penutup']

export function Bubble({ sText }) {
  return (
    <div className="rounded-2xl bg-[#e5ddd5] p-3">
      <div className="ml-auto max-w-[95%] whitespace-pre-wrap [overflow-wrap:anywhere] rounded-2xl rounded-tr-sm bg-[#dcf8c6] p-3 text-[12.5px] leading-relaxed text-slate-800 shadow-sm">{sText}</div>
    </div>
  )
}

export default function TemplateEditor({ vContent, onSave, bBusy }) {
  const vRef = useRef(null)
  const [sTpl, setTpl] = useState(vContent.Config.WaTpl)
  const vCfg = { ...vContent.Config, WaTpl: sTpl }
  const vSample = { FullName: 'Nama Tamu & Partner', Token: 'k7m2pqab' }
  const insert = (sKey) => {
    const t = vRef.current
    const nPos = t.selectionStart ?? sTpl.length
    setTpl(sTpl.slice(0, nPos) + `{${sKey}}` + sTpl.slice(t.selectionEnd ?? nPos))
  }
  const bDirty = sTpl !== vContent.Config.WaTpl

  return (
    <Card
      sTitle="Template pesan WhatsApp"
      sSub={`Salam otomatis: Muslim = salam & basmalah, ditutup Wassalamu'alaikum; non-Muslim = "${timeGreet()}" (sesuai jam WIB) tanpa salam penutup.`}
      vIcon={FileText}
      vRight={
        <div className="flex gap-2">
          <Btn v="light" bSm onClick={() => setTpl(vContent.Library.DefaultTemplate)}><RotateCcw size={14} />Bawaan</Btn>
          <Btn v="dark" bSm disabled={!bDirty || bBusy} onClick={() => onSave(sTpl)}><Save size={14} />Simpan</Btn>
        </div>
      }
    >
      <div className="mb-2 flex flex-wrap gap-1.5">
        {aVARS.map((k) => (
          <button key={k} type="button" onClick={() => insert(k)} className="rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1 font-mono text-[11px] text-blue-700 hover:bg-blue-100">{`{${k}}`}</button>
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-3 [&>*]:min-w-0">
        <textarea ref={vRef} className={sInputCls + ' min-h-[340px] font-mono text-xs leading-relaxed'} value={sTpl} onChange={(e) => setTpl(e.target.value)} maxLength={3000} />
        <div>
          <p className="mb-1.5 text-xs font-medium text-slate-600">Contoh tamu Muslim</p>
          <Bubble sText={renderMessage(vCfg, vContent.Couples, { ...vSample, Religion: 'MUSLIM' })} />
        </div>
        <div>
          <p className="mb-1.5 text-xs font-medium text-slate-600">Contoh tamu non-Muslim</p>
          <Bubble sText={renderMessage(vCfg, vContent.Couples, { ...vSample, Religion: 'NONMUSLIM' })} />
        </div>
      </div>
    </Card>
  )
}
