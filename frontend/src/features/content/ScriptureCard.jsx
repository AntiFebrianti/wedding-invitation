// =========================
// AYAT (tamu Muslim, bagian atas), HADITS (tamu Muslim, setelah RSVP; kutipan NU Online), KUTIPAN (tamu non-Muslim)
// =========================
import { useState } from 'react'
import { BookOpen, Save } from 'lucide-react'
import { Btn, Card, Field, Input, Select, Textarea } from '../../shared/ui.jsx'

function Preview({ vItem }) {
  if (!vItem) return null
  return (
    <div className="mt-3 rounded-2xl bg-slate-50 p-4 text-center">
      {vItem.arab && <p lang="ar" dir="rtl" className="font-arab text-xl leading-[2]">{vItem.arab}</p>}
      <p className="mt-2 text-xs italic text-slate-600">“{vItem.arti}”</p>
      <p className="mt-1 text-[11px] font-bold text-blue-600">({vItem.ref})</p>
    </div>
  )
}

export default function ScriptureCard({ vCfg, vLib, onSave, bBusy }) {
  const [v, setV] = useState(() => ({
    verseKey: vCfg.VerseKey, verseArb: vCfg.VerseArb, verseArt: vCfg.VerseArt, verseRef: vCfg.VerseRef,
    hadithOn: vCfg.HadithOn, hadithKey: vCfg.HadithKey, hadithArb: vCfg.HadithArb, hadithArt: vCfg.HadithArt, hadithRef: vCfg.HadithRef,
    quoteKey: vCfg.QuoteKey, quoteTxt: vCfg.QuoteTxt,
  }))
  const set = (k) => (e) => setV({ ...v, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value })

  return (
    <Card sTitle="Ayat, hadits & kutipan" sSub="Tamu Muslim melihat ayat (atas) dan hadits (setelah RSVP). Tamu non-Muslim melihat kutipan." vIcon={BookOpen}
      vRight={<Btn v="dark" bSm disabled={bBusy} onClick={() => onSave(v, 'Ayat & kutipan disimpan')}><Save size={14} />Simpan</Btn>}>
      <div className="grid gap-6 lg:grid-cols-3">
        <div>
          <Field sLabel="Ayat Al-Qur'an">
            <Select value={v.verseKey} onChange={set('verseKey')}>
              {Object.entries(vLib.Verses).map(([k, x]) => <option key={k} value={k}>{x.ref} · {x.tema}</option>)}
              <option value="custom">Tulis sendiri</option>
            </Select>
          </Field>
          {v.verseKey === 'custom' ? (
            <div className="mt-3 space-y-2">
              <Textarea dir="rtl" placeholder="Teks Arab" value={v.verseArb} onChange={set('verseArb')} />
              <Textarea placeholder="Terjemahan" value={v.verseArt} onChange={set('verseArt')} />
              <Input placeholder="Sumber, mis. QS. Ar-Rum : 21" value={v.verseRef} onChange={set('verseRef')} />
            </div>
          ) : <Preview vItem={vLib.Verses[v.verseKey]} />}
        </div>
        <div>
          <label className="mb-1.5 flex items-center gap-2 text-xs font-medium text-slate-600">
            <input type="checkbox" className="h-4 w-4 accent-blue-600" checked={v.hadithOn} onChange={set('hadithOn')} />
            Tampilkan hadits (kutipan NU Online)
          </label>
          <Select value={v.hadithKey} onChange={set('hadithKey')} disabled={!v.hadithOn}>
            {Object.entries(vLib.Hadiths).map(([k, x]) => <option key={k} value={k}>{x.ref} · {x.tema}</option>)}
            <option value="custom">Tulis sendiri</option>
          </Select>
          {v.hadithOn && (v.hadithKey === 'custom' ? (
            <div className="mt-3 space-y-2">
              <Textarea dir="rtl" placeholder="Teks Arab" value={v.hadithArb} onChange={set('hadithArb')} />
              <Textarea placeholder="Terjemahan" value={v.hadithArt} onChange={set('hadithArt')} />
              <Input placeholder="Sumber, mis. HR. Muslim" value={v.hadithRef} onChange={set('hadithRef')} />
            </div>
          ) : (
            <>
              <Preview vItem={vLib.Hadiths[v.hadithKey]} />
              <p className="mt-1.5 text-[11px] text-slate-400">Sumber: {vLib.Hadiths[v.hadithKey]?.src}</p>
            </>
          ))}
        </div>
        <div>
          <Field sLabel="Kutipan untuk tamu non-Muslim">
            <Select value={v.quoteKey} onChange={set('quoteKey')}>
              {Object.keys(vLib.Quotes).map((k, i) => <option key={k} value={k}>Kutipan {i + 1}</option>)}
              <option value="custom">Tulis sendiri</option>
            </Select>
          </Field>
          {v.quoteKey === 'custom'
            ? <Textarea className="mt-3" value={v.quoteTxt} onChange={set('quoteTxt')} maxLength={600} placeholder="Tulis kutipan" />
            : <p className="mt-3 rounded-2xl bg-slate-50 p-4 text-center font-display text-lg italic text-slate-700">“{vLib.Quotes[v.quoteKey]}”</p>}
        </div>
      </div>
    </Card>
  )
}
