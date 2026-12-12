// =========================
// TOMBOL "GOOGLE DRIVE GALLERY" + KETERANGAN (undangan & halaman /album)
// Status dari server (vDrive.State):
// - SOON   : tombol tampil tapi nonaktif + "dibuka mulai <H+1>" (tamu tahu albumnya akan ada)
// - OPEN   : tombol aktif + "dapat dilihat H+1 s/d H+30 (<rentang>)"  (H+1 tiba / dibuka manual admin)
// - CLOSED : tombol nonaktif + "sudah ditutup"
// =========================
import { FolderOpen, Lock } from 'lucide-react'
import { safeHref } from '../../shared/format.js'
import { dateLabel, rangeLabel } from './albumDates.js'

export default function DriveLink({ vDrive, bPill = false }) {
  if (!vDrive) return null
  const sUrl = vDrive.State === 'OPEN' ? safeHref(vDrive.Url) : ''
  const sRange = rangeLabel(vDrive.From, vDrive.To)
  const sNote = sUrl
    ? (sRange ? `Album Google Drive dapat dilihat H+1 s/d H+30 setelah acara (${sRange}).` : '')
    : vDrive.State === 'CLOSED'
      ? 'Akses album Google Drive sudah ditutup.'
      : vDrive.From ? `Album Google Drive dibuka mulai ${dateLabel(vDrive.From)} (H+1 setelah acara).` : 'Album Google Drive dibuka setelah acara.'
  const sBase = bPill
    ? 'inline-flex items-center gap-1.5 rounded-full border border-white/25 px-4 py-2 text-[11px] font-semibold text-white'
    : 'flex w-full items-center justify-center gap-2 rounded-xl border border-white/20 py-3 text-sm font-semibold text-white'
  return (
    <div className={bPill ? 'flex flex-col items-center gap-1.5' : 'mt-6'}>
      {sUrl
        ? <a href={sUrl} target="_blank" rel="noopener noreferrer" className={`${sBase} bg-white/10 hover:bg-white/20`}><FolderOpen size={bPill ? 13 : 16} />Google Drive Gallery</a>
        : <button type="button" disabled aria-disabled="true" className={`${sBase} cursor-not-allowed bg-white/5 opacity-55`}><Lock size={bPill ? 12 : 15} />Google Drive Gallery</button>}
      {sNote && <p className={`${bPill ? 'max-w-[260px]' : 'mt-2'} text-center text-[11px] leading-relaxed text-slate-400`}>{sNote}</p>}
    </div>
  )
}
