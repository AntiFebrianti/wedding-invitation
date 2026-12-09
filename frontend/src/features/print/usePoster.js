// =========================
// HOOK POSTER: muat font + foto poster sekali, lalu sediakan fungsi gambar per tamu
// Dipakai halaman Undangan Cetak (pratinjau & PDF) dan nanti Kirim WhatsApp (tahap 2).
// =========================
import { useCallback, useEffect, useState } from 'react'
import { inviteLink } from '../../shared/format.js'
import { baseUrl, cdn, readFocus } from '../../shared/media.js'
import { loadImage, loadPosterFonts, loadVipStamp } from './posterAssets.js'
import { renderPoster } from './posterRender.js'

// bVipStamp: tampilkan stempel VIP untuk tamu VIP (sakelar di menu Undangan Cetak)
export function usePoster(vContent, bVipStamp = true) {
  const sPhoto = vContent?.Config?.PosterPhoto || ''
  const [vImg, setImg] = useState(null)
  const [vStamp, setStamp] = useState(null)
  const [sState, setState] = useState('loading')   // loading | ready | error
  const [sErr, setErr] = useState('')

  useEffect(() => {
    let bAlive = true
    setState('loading')
    // 2400 px cukup untuk A4 300 dpi pada bingkai foto (lebar foto ±170 mm)
    Promise.all([loadPosterFonts(), sPhoto ? loadImage(cdn(baseUrl(sPhoto), 2400)) : Promise.resolve(null), loadVipStamp()])
      .then(([, vI, vS]) => { if (bAlive) { setImg(vI); setStamp(vS); setState('ready') } })
      .catch((e) => { if (bAlive) { setErr(e.message || 'Gagal memuat aset poster'); setState('error') } })
    return () => { bAlive = false }
  }, [sPhoto])

  const render = useCallback(
    (vGuest, sLang, nWidth) =>
      renderPoster({
        vCfg: vContent.Config, vCouples: vContent.Couples, vGuest, sLang: sLang || vGuest?.PosterLang || 'EN',
        vImg, vFocus: readFocus(sPhoto), sLink: inviteLink(vContent.Config.Domain, vGuest?.Token || 'contoh'), nWidth,
        vStamp: bVipStamp ? vStamp : null,
      }),
    [vContent, vImg, sPhoto, vStamp, bVipStamp],
  )

  return { bReady: sState === 'ready' && !!vContent, sState, sErr, render, bHasPhoto: !!sPhoto }
}
