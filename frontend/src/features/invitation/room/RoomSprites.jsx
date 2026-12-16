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
// Gambar & posisi per tema ada di roomSets.js (DEFAULT biru, BLUSH ivory & navy).
// =========================

const confetti = (aColors) => Array.from({ length: 16 }, (_, i) => {
  const nAng = -165 + (i * 150) / 15   // menyebar ke atas
  const nDist = 3.6 + (i % 4) * 1.3    // em
  return {
    x: Math.cos((nAng * Math.PI) / 180) * nDist,
    y: Math.sin((nAng * Math.PI) / 180) * nDist,
    c: aColors[i % aColors.length],
    d: (i % 3) * 0.08,
    r: i % 2 ? 'ra-star' : '',
  }
})
const pct = ([l, t, w, h]) => ({ left: `${l}%`, top: `${t}%`, width: `${w}%`, height: `${h}%` })

// Engsel daun tertutup = tepat di engsel daun terbuka (tepi kusen dalam).
// Gambar daun tertutup lebih lebar dari bukaan jendela, jadi titik putarnya bukan di tepi gambar:
// daun tertutup harus melebar dari titik yang sama tempat daun terbuka menghilang, supaya tidak muncul dari luar kusen.
function hinges(aSprites) {
  const get = (sCls) => aSprites.find((v) => v[5] === sCls)
  const [vSl, vSr, vDl, vDr] = ['ra-shut-l', 'ra-shut-r', 'ra-door-l', 'ra-door-r'].map(get)
  if (!vSl || !vSr || !vDl || !vDr) return {}
  return {
    'ra-door-l': `${(((vSl[1] + vSl[3]) - vDl[1]) / vDl[3]) * 100}% 50%`,
    'ra-door-r': `${((vSr[1] - vDr[1]) / vDr[3]) * 100}% 50%`,
  }
}

export default function RoomSprites({ vSet }) {
  const { aSprites, vFx } = vSet
  const aConfetti = confetti(vFx.aColors)
  const vHinge = hinges(aSprites)
  return (
    <div className="pointer-events-none absolute inset-0">
      {aSprites.map(([sImg, l, t, w, h, sCls], i) => (
        <img key={i} src={sImg} alt="" draggable="false" className={`ra absolute ${sCls}`} style={{ left: `${l}%`, top: `${t}%`, width: `${w}%`, height: `${h}%`, transformOrigin: vHinge[sCls] }} />
      ))}

      {/* cahaya pintu: kaca atas berpendar terus; lorong memancarkan cahaya saat pintu terbuka */}
      <span className="ra-transom absolute" style={pct(vFx.aTransom)} />
      <span className="ra-doorlight absolute" style={pct(vFx.aDoorLight)} />

      {/* konfeti & bintang saat kado terbuka */}
      <div className="absolute" style={{ left: `${vFx.aConfetti[0]}%`, top: `${vFx.aConfetti[1]}%` }}>
        {aConfetti.map((v, i) => (
          <span key={i} className={`ra-confetti absolute ${v.r}`}
            style={{ '--x': `${v.x}em`, '--y': `${v.y}em`, background: v.r ? 'none' : v.c, color: v.c, animationDelay: `${v.d}s` }}>
            {v.r ? '✦' : ''}
          </span>
        ))}
      </div>

      {/* Zzz hanya saat buaya tidur */}
      <div className="ra-zzz-wrap absolute" style={{ left: `${vFx.aZzz[0]}%`, top: `${vFx.aZzz[1]}%` }}>
        {['z', 'z', 'Z'].map((s, i) => (
          <span key={i} className="ra-zzz absolute font-display font-bold text-sky-100" style={{ animationDelay: `${i * 0.9}s`, fontSize: `${1.3 + i * 0.35}em` }}>{s}</span>
        ))}
      </div>

      {/* kilau di sekitar jendela pengantin */}
      {vFx.aTwinkle.map(([x, y], i) => (
        <span key={i} className="ra-twinkle absolute text-amber-200" style={{ left: `${x}%`, top: `${y}%`, animationDelay: `${i * 0.7}s` }}>✦</span>
      ))}
    </div>
  )
}
