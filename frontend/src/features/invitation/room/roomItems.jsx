// =========================
// DAFTAR BENDA MODE INTERAKTIF + ISI MASING-MASING
// Posisi dalam persen terhadap gambar ruangan (rasio 9:16), jadi tetap pas di semua ukuran layar.
// Kotak & label di bawah = tema Default; tema lain menimpanya lewat roomSets.js (vBoxes).
// Isi jendela memakai bagian undangan versi biasa (satu sumber data, RSVP tercatat di tempat yang sama).
// Ganti gambar ruangan = cukup sesuaikan angka kotak & label di sini.
// =========================
import { AlbumSec, Closing, Gallery, Hadith, Stories } from '../InvitationBottom.jsx'
import { CoupleSec, EventSec, LiveSec, Opening } from '../InvitationTop.jsx'
import { useInv } from '../motion.jsx'
import { Gifts, Rsvp } from '../RsvpGift.jsx'

// sId, label di ruangan, judul jendela, kotak [kiri, atas, lebar, tinggi] %, posisi label [x, y] %
export const aROOM_ITEMS = [
  { sId: 'gallery', sLabel: 'Galeri', sTitle: 'Galeri & Album Tamu', aBox: [33.5, 25, 32.5, 11.8], aLbl: [50, 36.6] },
  { sId: 'open', sLabel: 'Sambutan', sTitle: 'Sambutan', aBox: [5.5, 38.5, 22.5, 22.5], aLbl: [17.6, 60.4] },
  { sId: 'couple', sLabel: 'Tentang Kami', sTitle: 'Tentang Kami', aBox: [31.5, 38.8, 37, 20.6], aLbl: [50, 60.4] },
  { sId: 'event', sLabel: 'Waktu & Tempat', sTitle: 'Waktu & Tempat', aBox: [71.5, 38.6, 24, 26.4], aLbl: [83.4, 60.4] },
  { sId: 'story', sLabel: 'Cerita Kami', sTitle: 'Cerita Kami', aBox: [4.5, 64.8, 35, 15], aLbl: [22, 77.8] },
  { sId: 'rsvp', sLabel: 'RSVP', sTitle: 'Konfirmasi & Ucapan', aBox: [42.5, 63.8, 21.5, 15.6], aLbl: [53.6, 77.8] },
  { sId: 'gift', sLabel: 'Kado', sTitle: 'Tanda Kasih', aBox: [67.2, 63.6, 27.8, 15], aLbl: [81, 77.8] },
]

export const hasGift = (vInv) => vInv.Gifts.Accounts.length > 0 || Object.values(vInv.Gifts.Addresses).some((a) => a.Address)

export function RoomContent({ sId }) {
  const { vInv } = useInv()
  const empty = (s) => <p className="px-5 py-12 text-center text-sm text-slate-300">{s}</p>
  switch (sId) {
    case 'open': return <><Opening /><Hadith /><Closing /></>
    case 'couple': return <CoupleSec />
    // Album foto tamu digabung ke benda Galeri (tanpa gambar baru di ruangan)
    case 'gallery': return <>{vInv.Photos.length ? <Gallery /> : empty('Foto segera hadir.')}<AlbumSec /></>
    case 'event': return <><EventSec /><LiveSec /></>
    case 'story': return vInv.Stories.length ? <Stories /> : empty('Kisah kami segera hadir.')
    case 'rsvp': return <Rsvp />
    case 'gift': return <Gifts />
    default: return null
  }
}
