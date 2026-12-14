// =========================
// SET GAMBAR MODE INTERAKTIF PER TEMA
// DEFAULT = ruangan Betawi biru (assets/invitation/room), BLUSH = ruangan ivory & navy (assets/invitation/room-blush).
// Semua angka persen terhadap gambar 9:16 (1449x2576). Ganti gambar ruangan = sesuaikan angka di set terkait saja.
// - aSprites : [nama gambar, kiri, atas, lebar, tinggi (%), kelas animasi], urutan = urutan tumpukan (bawah ke atas)
// - vFx      : posisi cahaya pintu, Zzz buaya, kilau jendela, konfeti kado, warna konfeti
// - vBoxes   : kotak benda yang bisa diketuk [kiri, atas, lebar, tinggi] + posisi label [x, y]
// Gambar hanya diunduh untuk tema yang aktif (import Vite = URL, baru dimuat saat <img> tampil).
// =========================
const vBLUE = import.meta.glob('../../../assets/invitation/room/*.webp', { eager: true, import: 'default' })
const vBLUSH = import.meta.glob('../../../assets/invitation/room-blush/*.webp', { eager: true, import: 'default' })
const pick = (vGlob, sDir) => (sName) => vGlob[`../../../assets/invitation/${sDir}/${sName}.webp`]

// kelas animasi per benda (sama untuk semua tema; lihat index.css, kelas ra-*)
const vCLS = {
  'win-bare': '', 'shutter-l': 'ra-shut-l', 'shutter-r': 'ra-shut-r', 'door-l': 'ra-door-l', 'door-r': 'ra-door-r',
  'win-a': 'ra-win-a', 'win-b': 'ra-win-b', 'pintu-buka': '', 'daun-l': 'ra-daun-l', 'daun-r': 'ra-daun-r',
  'foto-l': 'ra-foto-l', 'foto-r': 'ra-foto-r', 'foto-m': 'ra-foto-m', ondel: 'ra-ondel',
  buaya: 'ra-buaya', 'buaya-merem': 'ra-buaya ra-buaya-merem', 'buaya-nguap': 'ra-buaya ra-buaya-nguap',
  surat: 'ra-surat', 'pos-tutup': 'ra-pos-tutup', kado: 'ra-kado', 'kado-buka': 'ra-kado-buka',
}
const build = (fImg, aPos) => aPos.map(([s, l, t, w, h]) => [fImg(s), l, t, w, h, vCLS[s]])

const fBlue = pick(vBLUE, 'room')
const fBlush = pick(vBLUSH, 'room-blush')

export const vROOM_SETS = {
  DEFAULT: {
    sBase: fBlue('base'),
    aSprites: build(fBlue, [
      ['win-bare', 30.642, 42.391, 38.785, 17.391], ['shutter-l', 30.918, 42.624, 8.765, 16.964], ['shutter-r', 60.179, 42.624, 9.11, 16.964],
      ['door-l', 36.577, 42.508, 12.905, 16.188], ['door-r', 49.482, 42.508, 13.389, 16.227],
      ['win-a', 30.642, 42.391, 38.785, 17.391], ['win-b', 30.642, 42.391, 38.785, 17.391],
      ['pintu-buka', 71.774, 44.255, 23.741, 21.429], ['daun-l', 73.706, 44.72, 10.076, 20.264], ['daun-r', 83.782, 44.72, 9.524, 20.264],
      ['foto-l', 33.402, 26.63, 16.011, 8.773], ['foto-r', 51.691, 26.708, 14.424, 9.161], ['foto-m', 43.892, 25.311, 12.284, 7.88],
      ['ondel', 5.866, 38.898, 22.222, 22.632],
      ['buaya', 8.144, 65.295, 27.812, 7.376], ['buaya-merem', 8.144, 65.295, 27.812, 7.376], ['buaya-nguap', 4.969, 65.295, 30.987, 7.376],
      ['surat', 45.204, 68.323, 8.558, 3.843], ['pos-tutup', 41.408, 65.062, 15.045, 11.258],
      ['kado', 67.564, 64.092, 26.915, 13.82], ['kado-buka', 69.841, 61.18, 26.501, 17.236],
    ]),
    vFx: {
      aTransom: [74, 39.6, 19, 4], aDoorLight: [71, 43, 25.5, 24], aZzz: [18, 65.6], aConfetti: [82, 65],
      aTwinkle: [[34, 41], [66, 43], [36, 55], [64, 53]], aColors: ['#fbbf24', '#38bdf8', '#f472b6', '#a3e635', '#ffffff'],
    },
    vBoxes: {
      gallery: [[33.5, 25, 32.5, 11.8], [50, 36.6]], open: [[5.5, 38.5, 22.5, 22.5], [17.6, 60.4]],
      couple: [[31.5, 38.8, 37, 20.6], [50, 60.4]], event: [[71.5, 38.6, 24, 26.4], [83.4, 60.4]],
      story: [[4.5, 64.8, 35, 15], [22, 77.8]], rsvp: [[42.5, 63.8, 21.5, 15.6], [53.6, 77.8]], gift: [[67.2, 63.6, 27.8, 15], [81, 77.8]],
    },
  },
  BLUSH: {
    sBase: fBlush('base'),
    aSprites: build(fBlush, [
      ['win-bare', 31.401, 39.984, 37.612, 17.081], ['shutter-l', 31.401, 40.45, 8.006, 16.615], ['shutter-r', 60.801, 40.45, 8.213, 16.149],
      ['door-l', 33.402, 39.984, 16.77, 16.498], ['door-r', 50.173, 39.984, 18.841, 16.537],
      ['win-a', 31.401, 39.984, 37.612, 17.081], ['win-b', 31.401, 39.984, 37.612, 17.081],
      ['pintu-buka', 73.982, 41.615, 18.357, 19.41], ['daun-l', 73.982, 41.887, 9.179, 19.138], ['daun-r', 83.161, 42.197, 9.179, 18.828],
      ['foto-l', 34.438, 23.68, 14.355, 10.093], ['foto-r', 52.036, 23.68, 13.043, 10.287], ['foto-m', 44.03, 21.739, 12.215, 9.433],
      ['ondel', 7.867, 36.491, 22.498, 24.573],
      ['buaya', 7.729, 61.646, 30.366, 8.307], ['buaya-merem', 7.729, 61.646, 30.366, 8.307], ['buaya-nguap', 7.729, 61.646, 30.366, 8.307],
      ['surat', 44.651, 65.023, 8.282, 4.27], ['pos-tutup', 42.926, 61.53, 21.118, 11.374],
      ['kado', 68.668, 58.967, 25.535, 15.955], ['kado-buka', 68.668, 57.259, 25.604, 17.663],
    ]),
    vFx: {
      aTransom: [73.8, 37.6, 17.4, 3], aDoorLight: [73, 41, 20.5, 20.5], aZzz: [15, 61.2], aConfetti: [81.6, 62],
      aTwinkle: [[31.5, 37.5], [67.5, 38.5], [32, 54], [67, 52]], aColors: ['#cda77f', '#e8bfc3', '#b97a86', '#1f2a44', '#ffffff'],
    },
    // label baris atas dinaikkan ke 56% agar tidak menutupi kado (kado di ruangan ivory letaknya lebih tinggi)
    vBoxes: {
      gallery: [[33.5, 21.2, 32.5, 13.4], [50, 34.8]], open: [[7, 36, 24, 25.6], [19, 56]],
      couple: [[31, 36, 38.5, 21.6], [50, 56]], event: [[70.5, 37.4, 26, 23.6], [83, 56]],
      story: [[5.5, 61, 34.5, 15.6], [22.5, 77]], rsvp: [[42.5, 61, 22, 14.8], [53.6, 77]], gift: [[68, 57.5, 27, 17.5], [81.5, 77]],
    },
  },
}

export const roomSet = (sTheme) => vROOM_SETS[sTheme] || vROOM_SETS.DEFAULT
