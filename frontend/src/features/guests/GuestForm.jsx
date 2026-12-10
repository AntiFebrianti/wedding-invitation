// =========================
// FORM TAMBAH / UBAH TAMU (modal)
// - Perorangan: nama, nomor WA (kosong = undangan cetak), pendamping (jumlah yang hadir diisi sendiri oleh tamu)
// - Ikut dicetak + bahasa poster: dipakai menu Undangan Cetak (tamu tanpa WA otomatis dicetak).
//   Tamu yang tidak dicetak selalu mendapat poster bahasa Inggris bila poster ikut dikirim lewat WA.
// - Grup WhatsApp: nama grup, tanpa nomor WA; perkiraan yang hadir (catering & souvenir); kuota konfirmasi
// =========================
import { useState } from 'react'
import { Save } from 'lucide-react'
import { sideNick } from '../../shared/format.js'
import { Btn, Field, Input, Modal, Segmented, Select } from '../../shared/ui.jsx'

export default function GuestForm({ vGuest, aCategories, vCouples, onSave, onClose, bBusy }) {
  const [v, setV] = useState(() => ({
    guestType: vGuest?.GuestType || 'PERSON',
    contactName: vGuest?.ContactName || '',
    displayName: vGuest?.DisplayName || '',
    waNo: vGuest?.WaNo || '',
    categoryId: vGuest?.CategoryId ?? aCategories[0]?.CategoryId ?? '',
    side: vGuest?.Side || 'GROOM',
    religion: vGuest?.Religion || 'MUSLIM',
    vip: vGuest?.Vip || false,
    companion: vGuest?.Companion || 'PARTNER',
    maxResp: vGuest?.MaxResp || 50,
    estPax: vGuest?.EstPax || '',
    print: vGuest?.Print || false,
    posterLang: vGuest?.PosterLang || 'EN',
  }))
  const bGroup = v.guestType === 'GROUP'
  const bNoWa = !bGroup && !v.waNo.trim()   // tamu cetak: wajib ikut dicetak
  const bPrint = bNoWa || v.print
  const [bRespTouched, setRespTouched] = useState(!!vGuest)
  const setEst = (e) => {
    const s = e.target.value
    // Grup baru: kuota konfirmasi ikut perkiraan, sampai kuota diubah sendiri
    setV({ ...v, estPax: s, ...(!bRespTouched && Number(s) > 0 ? { maxResp: Math.min(Number(s), 300) } : {}) })
  }
  const set = (sKey) => (e) => setV({ ...v, [sKey]: e.target.type === 'checkbox' ? e.target.checked : e.target.value })
  const submit = (e) => {
    e.preventDefault()
    onSave({ ...v, print: bPrint, categoryId: Number(v.categoryId), maxResp: bGroup ? Number(v.maxResp) || 50 : null, estPax: bGroup ? Number(v.estPax) || null : null })
  }

  return (
    <Modal sTitle={vGuest ? 'Ubah tamu' : 'Tambah tamu'} onClose={onClose}>
      <form onSubmit={submit} className="space-y-3">
        {!vGuest && (
          <Segmented aOptions={[['PERSON', 'Perorangan'], ['GROUP', 'Grup WhatsApp']]} sValue={v.guestType} onChange={(s) => setV({ ...v, guestType: s })} />
        )}
        {bGroup && <p className="rounded-xl bg-blue-50 p-3 text-xs text-blue-800">Satu link untuk satu grup. Setiap anggota mengisi nama & kehadirannya sendiri. Saat mengirim, pilih grupnya di WhatsApp.</p>}
        <div className="grid gap-3 sm:grid-cols-2">
          <Field sLabel={bGroup ? 'Nama grup *' : 'Nama kontak *'} sHint={bGroup ? 'Mis. Grup Alumni MTs (untuk admin)' : 'Nama seperti di kontak HP'}>
            <Input value={v.contactName} onChange={set('contactName')} required maxLength={80} />
          </Field>
          <Field sLabel="Nama di undangan" sHint={bGroup ? 'Mis. Rekan-rekan Alumni MTs' : 'Kosong = pakai nama kontak'}>
            <Input value={v.displayName} onChange={set('displayName')} maxLength={80} />
          </Field>
          {!bGroup && (
            <Field sLabel="Nomor WhatsApp" sHint="08…, 628…, atau +62…. Kosong = undangan cetak (tidak masuk antrean WA)">
              <Input value={v.waNo} onChange={set('waNo')} inputMode="tel" placeholder="Kosongkan untuk tamu cetak" />
            </Field>
          )}
          <Field sLabel="Kategori">
            <Select value={v.categoryId} onChange={set('categoryId')}>
              {aCategories.map((c) => <option key={c.CategoryId} value={c.CategoryId}>{c.Name}</option>)}
            </Select>
          </Field>
          <Field sLabel="Tamu dari pihak">
            <Select value={v.side} onChange={set('side')}>
              <option value="BRIDE">{sideNick(vCouples, 'BRIDE')}</option>
              <option value="GROOM">{sideNick(vCouples, 'GROOM')}</option>
            </Select>
          </Field>
          <Field sLabel="Agama" sHint={bGroup ? 'Mayoritas anggota grup' : 'Muslim: ayat & hadits; non-Muslim: kutipan'}>
            <Select value={v.religion} onChange={set('religion')}>
              <option value="MUSLIM">Muslim</option>
              <option value="NONMUSLIM">Non-Muslim</option>
            </Select>
          </Field>
          {bGroup ? (
            <>
              <Field sLabel="Perkiraan yang hadir (orang)" sHint="Untuk rekap catering & souvenir. Kosong = asumsi grup default di Ringkasan.">
                <Input type="number" min={1} max={500} value={v.estPax} onChange={setEst} placeholder="Mis. 10" />
              </Field>
              <Field sLabel="Kuota konfirmasi" sHint="Berapa anggota grup yang bisa mengisi kehadiran. Mencegah link disebar ke luar grup.">
                <Input type="number" min={1} max={300} value={v.maxResp} onChange={(e) => { setRespTouched(true); set('maxResp')(e) }} />
              </Field>
            </>
          ) : (
            <>
              <Field sLabel="Pendamping" sHint="Hanya untuk sapaan nama di undangan. Jumlah yang hadir diisi tamu sendiri.">
                <Select value={v.companion} onChange={set('companion')}>
                  <option value="PARTNER">& Partner</option>
                  <option value="FAMILY">& Keluarga</option>
                  <option value="NONE">Tanpa pendamping</option>
                </Select>
              </Field>
            </>
          )}
        </div>
        <label className="flex cursor-pointer items-center gap-2 rounded-2xl border border-slate-200 p-3 text-sm">
          <input type="checkbox" className="h-4 w-4 accent-blue-600" checked={v.vip} onChange={set('vip')} />
          {bGroup ? 'Grup VIP (badge & catatan area VIP di undangan)' : 'Tamu VIP (badge & catatan area VIP di undangan)'}
        </label>
        <div className="rounded-2xl border border-slate-200 p-3 text-sm">
          <label className={`flex items-center gap-2 ${bNoWa ? 'cursor-not-allowed text-slate-500' : 'cursor-pointer'}`}>
            <input type="checkbox" className="h-4 w-4 accent-blue-600" checked={bPrint} disabled={bNoWa} onChange={set('print')} />
            Ikut dicetak (masuk daftar Undangan Cetak)
          </label>
          {bNoWa && <p className="mt-1 text-xs text-slate-500">Tanpa nomor WA, tamu ini otomatis jadi tamu cetak.</p>}
          {bPrint && (
            <div className="mt-3 space-y-1.5">
              <span className="text-xs text-slate-500">Bahasa poster, dipakai juga bila poster ikut dikirim lewat WA (pesan & undangan online tetap bahasa Indonesia)</span>
              <Segmented aOptions={[['EN', 'Inggris (WANTED)'], ['ID', 'Indonesia (formal)']]} sValue={v.posterLang} onChange={(sL) => setV({ ...v, posterLang: sL })} />
            </div>
          )}
        </div>
        <Btn v="dark" type="submit" className="w-full" disabled={bBusy}>
          <Save size={16} />
          Simpan
        </Btn>
      </form>
    </Modal>
  )
}
