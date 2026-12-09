// =========================
// MYWUDINV005 - KISAH & GALERI: timeline kisah + maks. 15 foto galeri (6 per halaman di undangan)
// =========================
import { useState } from 'react'
import { ArrowDown, ArrowUp, Heart, Image as ImageIcon, Pencil, Plus, Save, Trash2, Upload, X } from 'lucide-react'
import { PageHead } from '../../shared/AppLayout.jsx'
import FocusPicker, { FocusButton } from '../../shared/FocusPicker.jsx'
import { focusStyle, readFocus, uploadMedia } from '../../shared/media.js'
import { useToast } from '../../shared/Toast.jsx'
import { Btn, Card, Field, Input, Spinner, Textarea } from '../../shared/ui.jsx'
import { api, useLoad } from '../../shared/useLoad.js'

function StoryForm({ vStory, onSave, onCancel }) {
  const [v, setV] = useState({ year: vStory?.Year || '', title: vStory?.Title || '', desc: vStory?.Desc || '' })
  const set = (k) => (e) => setV({ ...v, [k]: e.target.value })
  return (
    <div className="space-y-2 rounded-2xl border border-blue-200 bg-blue-50/40 p-4">
      <div className="grid gap-2 sm:grid-cols-[110px_1fr]">
        <Field sLabel="Tahun"><Input value={v.year} onChange={set('year')} maxLength={10} placeholder="2022" /></Field>
        <Field sLabel="Judul"><Input value={v.title} onChange={set('title')} maxLength={80} /></Field>
      </div>
      <Field sLabel="Cerita"><Textarea value={v.desc} onChange={set('desc')} maxLength={600} /></Field>
      <div className="flex justify-end gap-2">
        <Btn v="soft" bSm onClick={onCancel}><X size={14} />Batal</Btn>
        <Btn v="dark" bSm disabled={!v.title.trim()} onClick={() => onSave(v)}><Save size={14} />Simpan</Btn>
      </div>
    </div>
  )
}

export default function StoriesPage() {
  const toast = useToast()
  const { vData: v, bLoading, act } = useLoad('/stories')
  const [vEdit, setEdit] = useState(null) // 'new' | story
  const [bUp, setUp] = useState(false)
  const [vFocusPhoto, setFocusPhoto] = useState(null)
  if (bLoading || !v) return <Spinner />

  const saveStory = async (vBody) => {
    const bNew = vEdit === 'new'
    if (await act(() => (bNew ? api.post('/stories', vBody) : api.put(`/stories/${vEdit.StoryId}`, vBody)), 'Kisah disimpan')) setEdit(null)
  }
  const reorder = (sWhat, aItems, sKey, i, d) => {
    const a = aItems.map((x) => x[sKey])
    ;[a[i], a[i + d]] = [a[i + d], a[i]]
    act(() => api.put(`/stories/order/${sWhat}`, { ids: a }))
  }
  const onPhotos = async (e) => {
    const aFiles = [...(e.target.files || [])].slice(0, v.MaxPhotos - v.Photos.length)
    e.target.value = ''
    if (!aFiles.length) return
    setUp(true)
    const aItems = []
    try {
      for (const f of aFiles) aItems.push({ url: await uploadMedia(f, 'photo', 1600), caption: '' })
    } catch (vError) {
      toast.error(vError.message)
    }
    if (aItems.length) await act(() => api.post('/stories/photos', { items: aItems }), `${aItems.length} foto ditambahkan`)
    setUp(false)
  }
  const bFull = v.Photos.length >= v.MaxPhotos

  return (
    <>
      <PageHead sTitle="Kisah & Galeri" />
      <div className="grid gap-6 lg:grid-cols-2">
        <Card sTitle="Kisah kami" sSub="Urutan tampil dari atas ke bawah" vIcon={Heart}
          vRight={vEdit !== 'new' && <Btn v="light" bSm onClick={() => setEdit('new')}><Plus size={14} />Tambah</Btn>}>
          <div className="space-y-3">
            {vEdit === 'new' && <StoryForm onSave={saveStory} onCancel={() => setEdit(null)} />}
            {v.Stories.map((s, i) =>
              vEdit?.StoryId === s.StoryId ? (
                <StoryForm key={s.StoryId} vStory={s} onSave={saveStory} onCancel={() => setEdit(null)} />
              ) : (
                <div key={s.StoryId} className="flex gap-3 rounded-2xl bg-slate-50 p-4">
                  <span className="h-fit rounded-full bg-blue-100 px-2.5 py-0.5 text-[11px] font-bold text-blue-700">{s.Year || '—'}</span>
                  <div className="flex-1"><p className="text-sm font-semibold text-slate-900">{s.Title}</p><p className="mt-0.5 text-xs text-slate-500">{s.Desc}</p></div>
                  <div className="flex flex-col gap-1">
                    {i > 0 && <button onClick={() => reorder('stories', v.Stories, 'StoryId', i, -1)} className="text-slate-400 hover:text-slate-900" aria-label="Naik"><ArrowUp size={14} /></button>}
                    {i < v.Stories.length - 1 && <button onClick={() => reorder('stories', v.Stories, 'StoryId', i, 1)} className="text-slate-400 hover:text-slate-900" aria-label="Turun"><ArrowDown size={14} /></button>}
                  </div>
                  <div className="flex flex-col gap-1">
                    <button onClick={() => setEdit(s)} className="text-slate-400 hover:text-slate-900" aria-label="Ubah"><Pencil size={14} /></button>
                    <button onClick={() => window.confirm('Hapus kisah ini?') && act(() => api.del(`/stories/${s.StoryId}`), 'Kisah dihapus')} className="text-slate-400 hover:text-red-600" aria-label="Hapus"><Trash2 size={14} /></button>
                  </div>
                </div>
              ),
            )}
            {!v.Stories.length && vEdit !== 'new' && <p className="text-xs text-slate-400">Belum ada kisah. Bagian kisah disembunyikan di undangan.</p>}
          </div>
        </Card>

        <Card sTitle={`Galeri (${v.Photos.length}/${v.MaxPhotos})`} sSub="Di undangan tampil kolase 6 foto per halaman" vIcon={ImageIcon}
          vRight={
            <label className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium ${bFull || bUp ? 'cursor-not-allowed bg-slate-100 text-slate-400' : 'cursor-pointer bg-blue-600 text-white hover:bg-blue-700'}`}>
              <Upload size={14} />{bUp ? 'Mengunggah…' : 'Unggah'}
              <input type="file" accept="image/*" multiple className="hidden" disabled={bFull || bUp} onChange={onPhotos} />
            </label>
          }>
          <div className="grid grid-cols-3 gap-2">
            {v.Photos.map((p, i) => (
              <figure key={p.PhotoId} className="relative">
                <img src={p.Url} alt={p.Caption} className="aspect-square w-full rounded-xl object-cover ring-1 ring-slate-200" style={focusStyle(p.Url)} />
                <span className="absolute left-1 top-1"><FocusButton bSet={readFocus(p.Url).bSet} onClick={() => setFocusPhoto(p)} /></span>
                <button onClick={() => act(() => api.del(`/stories/photos/${p.PhotoId}`), 'Foto dihapus')} aria-label="Hapus foto" className="absolute right-1 top-1 grid h-7 w-7 place-items-center rounded-full bg-white/90 text-red-600 shadow"><Trash2 size={13} /></button>
                <div className="absolute inset-x-1 bottom-1 flex justify-between">
                  {i > 0 ? <button onClick={() => reorder('photos', v.Photos, 'PhotoId', i, -1)} className="rounded-md bg-white/90 px-1.5 text-xs" aria-label="Geser kiri">‹</button> : <span />}
                  {i < v.Photos.length - 1 && <button onClick={() => reorder('photos', v.Photos, 'PhotoId', i, 1)} className="rounded-md bg-white/90 px-1.5 text-xs" aria-label="Geser kanan">›</button>}
                </div>
                <input defaultValue={p.Caption} placeholder="Keterangan" maxLength={80} onBlur={(e) => e.target.value !== p.Caption && act(() => api.put(`/stories/photos/${p.PhotoId}`, { caption: e.target.value }), 'Keterangan disimpan')} className="mt-1 w-full rounded-lg border border-slate-200 px-2 py-1 text-[11px]" />
              </figure>
            ))}
          </div>
          {!v.Photos.length && <p className="text-xs text-slate-400">Belum ada foto. Galeri disembunyikan di undangan.</p>}
          {vFocusPhoto && (
            <FocusPicker sUrl={vFocusPhoto.Url} onClose={() => setFocusPhoto(null)}
              onSave={(sNew) => act(() => api.put(`/stories/photos/${vFocusPhoto.PhotoId}`, { url: sNew }), 'Titik fokus disimpan')} />
          )}
        </Card>
      </div>
    </>
  )
}
