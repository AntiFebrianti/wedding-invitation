// =========================
// MYWUDINV004 - KONTEN & MEDIA: acara, mempelai, ayat/hadits/kutipan, foto sampul & latar, musik, tampilan
// =========================
import { useState } from 'react'
import { CalendarDays, Monitor, Save } from 'lucide-react'
import { PageHead } from '../../shared/AppLayout.jsx'
import { Btn, Card, Field, Input, Segmented, Select, Spinner, Textarea } from '../../shared/ui.jsx'
import { api, useLoad } from '../../shared/useLoad.js'
import CoupleCard from './CoupleCard.jsx'
import { MusicCard, PhotoSet } from './MediaCards.jsx'
import ScriptureCard from './ScriptureCard.jsx'

const aEVENT_KEYS = ['hashtag', 'domain', 'eventDate', 'akadStart', 'akadEnd', 'resepStart', 'resepEnd', 'venueName', 'venueAddr', 'mapsUrl', 'liveUrl']
const pascal = (s) => s[0].toUpperCase() + s.slice(1)

function EventCard({ vCfg, onSave, bBusy }) {
  const [v, setV] = useState(() => Object.fromEntries(aEVENT_KEYS.map((k) => [k, vCfg[pascal(k)] || ''])))
  const set = (k) => (e) => setV({ ...v, [k]: e.target.value })
  return (
    <Card sTitle="Acara" sSub="Satu lokasi, akad & resepsi di hari yang sama. Tanggal boleh dikosongkan dulu." vIcon={CalendarDays}
      vRight={<Btn v="dark" bSm disabled={bBusy} onClick={() => onSave({ ...v, eventDate: v.eventDate || null })}><Save size={14} />Simpan</Btn>}>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field sLabel="Tanggal acara" sHint="Kosong = 'Tanggal segera diumumkan' & hitung mundur disembunyikan">
          <div className="flex gap-2"><Input type="date" value={v.eventDate} onChange={set('eventDate')} />{v.eventDate && <Btn v="soft" bSm onClick={() => setV({ ...v, eventDate: '' })}>Kosongkan</Btn>}</div>
        </Field>
        <Field sLabel="Hashtag"><Input value={v.hashtag} onChange={set('hashtag')} maxLength={40} /></Field>
        <Field sLabel="Akad mulai – selesai"><div className="flex gap-2"><Input type="time" value={v.akadStart} onChange={set('akadStart')} /><Input type="time" value={v.akadEnd} onChange={set('akadEnd')} /></div></Field>
        <Field sLabel="Resepsi mulai – selesai"><div className="flex gap-2"><Input type="time" value={v.resepStart} onChange={set('resepStart')} /><Input type="time" value={v.resepEnd} onChange={set('resepEnd')} /></div></Field>
        <Field sLabel="Nama gedung / lokasi"><Input value={v.venueName} onChange={set('venueName')} maxLength={120} /></Field>
        <Field sLabel="Link Google Maps" sHint="Kosong = dicari otomatis dari nama & alamat"><Input value={v.mapsUrl} onChange={set('mapsUrl')} placeholder="https://maps.app.goo.gl/…" /></Field>
        <div className="sm:col-span-2"><Field sLabel="Alamat lengkap"><Textarea value={v.venueAddr} onChange={set('venueAddr')} maxLength={300} className="min-h-[70px]" /></Field></div>
        <Field sLabel="Link live streaming (opsional)" sHint="Kosongkan bila belum ada: bagian Live Streaming tidak ditampilkan di undangan."><Input value={v.liveUrl} onChange={set('liveUrl')} placeholder="https://youtube.com/…" /></Field>
        <Field sLabel="Domain undangan" sHint="Dipakai di link WA, mis. undangan.antiasep.my.id"><Input value={v.domain} onChange={set('domain')} placeholder="undangan.domainkalian.my.id" /></Field>
      </div>
    </Card>
  )
}

function DisplayCard({ vCfg, aMusic, onSave }) {
  return (
    <Card sTitle="Tampilan undangan" vIcon={Monitor}>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field sLabel="Animasi" sHint="Lembut: sampul bergeser naik, foto buram → tajam, section muncul pelan. Otomatis mati jika HP tamu mengaktifkan 'kurangi gerakan'.">
          <Segmented aOptions={[['SOFT', 'Lembut'], ['OFF', 'Mati']]} sValue={vCfg.AnimMode} onChange={(s) => onSave({ animMode: s })} />
        </Field>
        <Field sLabel="Efek kaca" sHint="Ringan: tanpa efek buram di belakang kartu. Pilih jika scroll patah-patah di HP Android kelas bawah.">
          <Segmented aOptions={[['BLUR', 'Blur'], ['FLAT', 'Ringan']]} sValue={vCfg.GlassMode} onChange={(s) => onSave({ glassMode: s })} />
        </Field>
        <Field sLabel="Tema warna" sHint="Berlaku untuk undangan tamu, Mode Interaktif, dan halaman album. Romantic Blush: ivory & navy dengan aksen dusty pink dan champagne. Dashboard admin tidak berubah.">
          <Segmented aOptions={[['DEFAULT', 'Default (biru)'], ['BLUSH', 'Romantic Blush']]} sValue={vCfg.Theme || 'DEFAULT'} onChange={(s) => onSave({ theme: s })} />
        </Field>
        <Field sLabel="Mode Interaktif (ruangan Betawi)" sHint="Aktif: di sampul muncul tombol kedua 'Mode Interaktif'. Undangan biasa tetap jadi pilihan utama. Matikan bila ilustrasi belum siap.">
          <Segmented aOptions={[[true, 'Aktif'], [false, 'Mati']]} sValue={!!vCfg.RoomMode} onChange={(b) => onSave({ roomMode: b })} />
        </Field>
        {vCfg.RoomMode && (
          <Field sLabel="Musik Mode Interaktif" sHint="Lagu diambil dari daftar Musik latar (bagian lagu yang diatur di sana ikut dipakai). Berganti otomatis saat tamu pindah mode.">
            <Select value={vCfg.RoomMusicId || 0} onChange={(e) => onSave({ roomMusicId: Number(e.target.value) })}>
              <option value={0}>Sama dengan undangan biasa</option>
              {aMusic.filter((m) => m.AudioUrl).map((m) => <option key={m.MusicId} value={m.MusicId}>{m.Title}</option>)}
            </Select>
          </Field>
        )}
      </div>
    </Card>
  )
}

export default function ContentPage() {
  const { vData: v, setData, bLoading, bBusy, act } = useLoad('/content')
  if (bLoading || !v) return <Spinner />

  const saveCfg = async (vBody, sOk = 'Pengaturan disimpan') => {
    const vCfg = await act(() => api.put('/content/config', vBody), sOk, false)
    if (vCfg) setData({ ...v, Config: vCfg })
    return vCfg
  }
  const saveCouple = async (sSide, vBody) => {
    const vCouples = await act(() => api.put(`/content/couples/${sSide}`, vBody), 'Data mempelai disimpan', false)
    if (vCouples) setData({ ...v, Couples: vCouples })
  }
  const setMusic = (aMusic) => setData({ ...v, Music: aMusic })

  return (
    <>
      <PageHead sTitle="Konten & Media" sSub="Perubahan langsung tampil di undangan setelah disimpan." />
      <div className="space-y-6">
        <EventCard vCfg={v.Config} onSave={saveCfg} bBusy={bBusy} />
        <div className="grid gap-6 lg:grid-cols-2">
          <CoupleCard sSide="BRIDE" vCouple={v.Couples.BRIDE} onSave={saveCouple} bBusy={bBusy} />
          <CoupleCard sSide="GROOM" vCouple={v.Couples.GROOM} onSave={saveCouple} bBusy={bBusy} />
        </div>
        <ScriptureCard vCfg={v.Config} vLib={v.Library} onSave={saveCfg} bBusy={bBusy} />
        <PhotoSet sKey="coverUrls" nMax={5} aUrls={v.Config.CoverUrls} onSave={saveCfg}
          sTitle="Foto sampul & hero (slideshow)" sSub="Maks. 5 foto potret. Berganti tiap ±5 detik dengan zoom pelan. Kosong = foto contoh." />
        <PhotoSet sKey="bgUrls" nMax={3} aUrls={v.Config.BgUrls} onSave={saveCfg}
          sTitle="Foto latar di balik kaca" sSub="Maks. 3 foto. Diam di belakang isi undangan dan berganti halus per section. Kosong = memakai foto sampul. Pilih foto yang tenang." />
        <MusicCard vCfg={v.Config} aMusic={v.Music} onSaveCfg={saveCfg} onMusic={setMusic} />
        <DisplayCard vCfg={v.Config} aMusic={v.Music} onSave={saveCfg} />
      </div>
    </>
  )
}
