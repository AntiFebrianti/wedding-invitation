// =========================
// ASET FOTO BERBINGKAI (font + gambar), dimuat sekali saat pembuat bingkai dibuka
// Font lewat FontFace (canvas tidak menunggu font CSS). Tidak ikut dimuat undangan / album biasa.
// =========================
import unifUrl from '@fontsource/unifrakturmaguntia/files/unifrakturmaguntia-latin-400-normal.woff2?url'
import antonUrl from '@fontsource/anton/files/anton-latin-400-normal.woff2?url'
import pinyonUrl from '@fontsource/pinyon-script/files/pinyon-script-latin-400-normal.woff2?url'
import pop400Url from '@fontsource/poppins/files/poppins-latin-400-normal.woff2?url'
import pop700Url from '@fontsource/poppins/files/poppins-latin-700-normal.woff2?url'
import pfd400Url from '@fontsource/playfair-display/files/playfair-display-latin-400-normal.woff2?url'
import ost400Url from '@fontsource/old-standard-tt/files/old-standard-tt-latin-400-normal.woff2?url'
import paperUrl from '../../assets/album/paper.webp'
import leafUrl from '../../assets/album/leaf.webp'
import monoUrl from '../../assets/brand/monogram.webp'

let pAssets = null

const img = (sSrc) => new Promise((fnOk, fnErr) => {
  const v = new Image()
  v.onload = () => fnOk(v)
  v.onerror = fnErr
  v.src = sSrc
})

// Logo AA diwarnai satu warna (tanpa ctx.filter agar jalan juga di Safari lama)
function tint(vImg, sColor) {
  const c = document.createElement('canvas')
  c.width = vImg.naturalWidth; c.height = vImg.naturalHeight
  const x = c.getContext('2d')
  x.drawImage(vImg, 0, 0)
  x.globalCompositeOperation = 'source-in'
  x.fillStyle = sColor
  x.fillRect(0, 0, c.width, c.height)
  return c
}

export function loadFrameAssets() {
  if (pAssets) return pAssets
  const aFonts = [
    ['FrBlack', unifUrl, {}], ['FrAnton', antonUrl, {}], ['FrScript', pinyonUrl, {}],
    ['FrSans', pop400Url, { weight: '400' }], ['FrSans', pop700Url, { weight: '700' }],
    ['FrDisplay', pfd400Url, {}], ['FrSerif', ost400Url, {}],
  ]
  pAssets = Promise.all([
    ...aFonts.map(([sName, sUrl, vDesc]) => new FontFace(sName, `url(${sUrl})`, vDesc).load().then((f) => document.fonts.add(f))),
    img(paperUrl), img(leafUrl), img(monoUrl),
  ]).then((a) => {
    const [vPaper, vLeaf, vMono] = a.slice(-3)
    return { vPaper, vLeaf, vMonoDark: tint(vMono, '#1c1c1c') }
  }).catch((e) => { pAssets = null; throw e })
  return pAssets
}
