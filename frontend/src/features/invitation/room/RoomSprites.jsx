// =========================
// LAPISAN ANIMASI MODE INTERAKTIF
// Benda dipotong dari gambar ruangan menjadi PNG/WebP transparan dan diletakkan tepat di posisi aslinya (persen),
// lalu digerakkan dengan CSS. Latar (base.webp) sudah ditambal di bawah benda agar tidak ada bayangan ganda.
// Gerakan dari gambar ini: ondel-ondel bergoyang, foto bergiliran, kado memantul + konfeti, buaya bernapas + Zzz,
// amplop bergoyang, kilau di jendela. Gerakan yang mengubah bentuk (melambai, jendela menutup, menguap,
// tutup kotak pos, pita lepas) menunggu gambar tambahan dari Gemini.
// Pengguna yang mematikan animasi di HP-nya (prefers-reduced-motion) melihat gambar diam.
// =========================
import imgBuaya from '../../../assets/invitation/room/buaya.webp'
import imgFotoL from '../../../assets/invitation/room/foto-l.webp'
import imgFotoM from '../../../assets/invitation/room/foto-m.webp'
import imgFotoR from '../../../assets/invitation/room/foto-r.webp'
import imgKado from '../../../assets/invitation/room/kado.webp'
import imgOndel from '../../../assets/invitation/room/ondel.webp'
import imgSurat from '../../../assets/invitation/room/surat.webp'

// [gambar, kiri, atas, lebar, tinggi (%), kelas animasi]
const aSPRITES = [
  [imgFotoL, 33.402, 26.63, 16.011, 8.773, 'ra-foto-l'],
  [imgFotoR, 51.691, 26.708, 14.424, 9.161, 'ra-foto-r'],
  [imgFotoM, 43.892, 25.311, 12.284, 7.88, 'ra-foto-m'],
  [imgOndel, 5.866, 38.898, 22.222, 22.632, 'ra-ondel'],
  [imgBuaya, 8.144, 65.295, 27.812, 7.376, 'ra-buaya'],
  [imgSurat, 45.204, 68.323, 8.558, 3.843, 'ra-surat'],
  [imgKado, 67.564, 64.092, 26.915, 13.82, 'ra-kado'],
]

const aCONFETTI = Array.from({ length: 14 }, (_, i) => {
  const nAng = -160 + (i * 140) / 13   // menyebar ke atas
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
      {aSPRITES.map(([sImg, l, t, w, h, sCls]) => (
        <img key={sCls} src={sImg} alt="" draggable="false" className={`ra absolute ${sCls}`} style={{ left: `${l}%`, top: `${t}%`, width: `${w}%`, height: `${h}%` }} />
      ))}

      {/* konfeti & bintang dari kado */}
      <div className="absolute" style={{ left: '81%', top: '66%' }}>
        {aCONFETTI.map((v, i) => (
          <span key={i} className={`ra-confetti absolute ${v.r}`}
            style={{ '--x': `${v.x}em`, '--y': `${v.y}em`, background: v.r ? 'none' : v.c, color: v.c, animationDelay: `${v.d}s` }}>
            {v.r ? '✦' : ''}
          </span>
        ))}
      </div>

      {/* Zzz buaya tidur */}
      <div className="absolute" style={{ left: '18%', top: '65.6%' }}>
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
