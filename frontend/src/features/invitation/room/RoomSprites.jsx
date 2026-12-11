// =========================
// LAPISAN ANIMASI MODE INTERAKTIF
// Benda dipotong dari gambar ruangan + 7 gambar keadaan dari Gemini (jendela tertutup, tanpa daun jendela,
// lambaian ke-2, buaya merem & menguap, kotak pos tertutup, kado terbuka). Semua diletakkan tepat di posisi
// aslinya (persen terhadap gambar 9:16) lalu diatur dengan CSS (index.css, kelas ra-*):
// - Jendela 12 dtk : terbuka + pengantin melambai -> daun jendela berayun menutup -> tertutup -> membuka lagi
// - Pintu 10 dtk   : tertutup (kaca atas berpendar) -> berayun terbuka, lorong bercahaya -> menutup lagi
// - Buaya 9 dtk    : melek -> berkedip -> menguap -> tidur (Zzz) -> bangun
// - Kotak pos 7 dtk: tertutup -> terbuka, amplop keluar & bergoyang -> amplop masuk -> tertutup
// - Kado 6 dtk     : memantul -> kotak terbuka + pita lepas + konfeti -> kembali tertutup
// - Ondel-ondel bergoyang, foto galeri bergiliran (dari gambar asli)
// Pengguna yang mematikan animasi di HP-nya (prefers-reduced-motion) melihat gambar diam.
// =========================
import imgBuaya from '../../../assets/invitation/room/buaya.webp'
import imgBuayaMerem from '../../../assets/invitation/room/buaya-merem.webp'
import imgBuayaNguap from '../../../assets/invitation/room/buaya-nguap.webp'
import imgDaunL from '../../../assets/invitation/room/daun-l.webp'
import imgDaunR from '../../../assets/invitation/room/daun-r.webp'
import imgDoorL from '../../../assets/invitation/room/door-l.webp'
import imgDoorR from '../../../assets/invitation/room/door-r.webp'
import imgFotoL from '../../../assets/invitation/room/foto-l.webp'
import imgFotoM from '../../../assets/invitation/room/foto-m.webp'
import imgFotoR from '../../../assets/invitation/room/foto-r.webp'
import imgKado from '../../../assets/invitation/room/kado.webp'
import imgKadoBuka from '../../../assets/invitation/room/kado-buka.webp'
import imgOndel from '../../../assets/invitation/room/ondel.webp'
import imgPintuBuka from '../../../assets/invitation/room/pintu-buka.webp'
import imgPosTutup from '../../../assets/invitation/room/pos-tutup.webp'
import imgShutL from '../../../assets/invitation/room/shutter-l.webp'
import imgShutR from '../../../assets/invitation/room/shutter-r.webp'
import imgSurat from '../../../assets/invitation/room/surat.webp'
import imgWinA from '../../../assets/invitation/room/win-a.webp'
import imgWinB from '../../../assets/invitation/room/win-b.webp'
import imgWinBare from '../../../assets/invitation/room/win-bare.webp'

// [gambar, kiri, atas, lebar, tinggi (%), kelas animasi] - urutan = urutan tumpukan (bawah ke atas)
const aSPRITES = [
  // jendela pengantin
  [imgWinBare, 30.642, 42.391, 38.785, 17.391, ''],
  [imgShutL, 30.918, 42.624, 8.765, 16.964, 'ra-shut-l'],
  [imgShutR, 60.179, 42.624, 9.11, 16.964, 'ra-shut-r'],
  [imgDoorL, 36.577, 42.508, 12.905, 16.188, 'ra-door-l'],
  [imgDoorR, 49.482, 42.508, 13.389, 16.227, 'ra-door-r'],
  [imgWinA, 30.642, 42.391, 38.785, 17.391, 'ra-win-a'],
  [imgWinB, 30.642, 42.391, 38.785, 17.391, 'ra-win-b'],
  // pintu Waktu & Tempat: lorong (selalu ada di bawah) + dua daun pintu berayun
  [imgPintuBuka, 71.774, 44.255, 23.741, 21.429, ''],
  [imgDaunL, 73.706, 44.72, 10.076, 20.264, 'ra-daun-l'],
  [imgDaunR, 83.782, 44.72, 9.524, 20.264, 'ra-daun-r'],
  // galeri
  [imgFotoL, 33.402, 26.63, 16.011, 8.773, 'ra-foto-l'],
  [imgFotoR, 51.691, 26.708, 14.424, 9.161, 'ra-foto-r'],
  [imgFotoM, 43.892, 25.311, 12.284, 7.88, 'ra-foto-m'],
  // ondel-ondel
  [imgOndel, 5.866, 38.898, 22.222, 22.632, 'ra-ondel'],
  // buaya: melek (dasar), merem, menguap
  [imgBuaya, 8.144, 65.295, 27.812, 7.376, 'ra-buaya'],
  [imgBuayaMerem, 8.144, 65.295, 27.812, 7.376, 'ra-buaya ra-buaya-merem'],
  [imgBuayaNguap, 4.969, 65.295, 30.987, 7.376, 'ra-buaya ra-buaya-nguap'],
  // kotak pos: terbuka = gambar dasar; tertutup menimpa; amplop keluar-masuk
  [imgSurat, 45.204, 68.323, 8.558, 3.843, 'ra-surat'],
  [imgPosTutup, 41.408, 65.062, 15.045, 11.258, 'ra-pos-tutup'],
  // kado: tertutup memantul, lalu terbuka
  [imgKado, 67.564, 64.092, 26.915, 13.82, 'ra-kado'],
  [imgKadoBuka, 69.841, 61.18, 26.501, 17.236, 'ra-kado-buka'],
]

const aCONFETTI = Array.from({ length: 16 }, (_, i) => {
  const nAng = -165 + (i * 150) / 15   // menyebar ke atas
  const nDist = 3.6 + (i % 4) * 1.3    // em
  return {
    x: Math.cos((nAng * Math.PI) / 180) * nDist,
    y: Math.sin((nAng * Math.PI) / 180) * nDist,
    c: ['#fbbf24', '#38bdf8', '#f472b6', '#a3e635', '#ffffff'][i % 5],
    d: (i % 3) * 0.08,
    r: i % 2 ? 'ra-star' : '',
  }
})

export default function RoomSprites() {
  return (
    <div className="pointer-events-none absolute inset-0">
      {aSPRITES.map(([sImg, l, t, w, h, sCls], i) => (
        <img key={i} src={sImg} alt="" draggable="false" className={`ra absolute ${sCls}`} style={{ left: `${l}%`, top: `${t}%`, width: `${w}%`, height: `${h}%` }} />
      ))}

      {/* cahaya pintu: kaca atas berpendar terus; lorong memancarkan cahaya saat pintu terbuka */}
      <span className="ra-transom absolute" style={{ left: '74%', top: '39.6%', width: '19%', height: '4%' }} />
      <span className="ra-doorlight absolute" style={{ left: '71%', top: '43%', width: '25.5%', height: '24%' }} />

      {/* konfeti & bintang saat kado terbuka */}
      <div className="absolute" style={{ left: '82%', top: '65%' }}>
        {aCONFETTI.map((v, i) => (
          <span key={i} className={`ra-confetti absolute ${v.r}`}
            style={{ '--x': `${v.x}em`, '--y': `${v.y}em`, background: v.r ? 'none' : v.c, color: v.c, animationDelay: `${v.d}s` }}>
            {v.r ? '✦' : ''}
          </span>
        ))}
      </div>

      {/* Zzz hanya saat buaya tidur */}
      <div className="ra-zzz-wrap absolute" style={{ left: '18%', top: '65.6%' }}>
        {['z', 'z', 'Z'].map((s, i) => (
          <span key={i} className="ra-zzz absolute font-display font-bold text-sky-100" style={{ animationDelay: `${i * 0.9}s`, fontSize: `${1.3 + i * 0.35}em` }}>{s}</span>
        ))}
      </div>

      {/* kilau di sekitar jendela pengantin */}
      {[[34, 41], [66, 43], [36, 55], [64, 53]].map(([x, y], i) => (
        <span key={i} className="ra-twinkle absolute text-amber-200" style={{ left: `${x}%`, top: `${y}%`, animationDelay: `${i * 0.7}s` }}>✦</span>
      ))}
    </div>
  )
}
