// =========================
// UNDUH ALBUM TAMU SEBAGAI ZIP (di browser admin, tanpa Python)
// - Foto ASLI diambil dari Cloudinary (CORS diizinkan), disimpan tanpa kompresi ulang (mode "store": JPEG sudah terkompres)
// - Chrome / Edge laptop: ZIP ditulis langsung ke disk (showSaveFilePicker) -> satu file berapa pun besarnya
// - Browser lain: ZIP dipecah per ±300 MB agar memori tidak penuh (Album-Keluarga-1.zip, -2.zip, ...)
// - Mengunduh memakai kuota bandwidth Cloudinary (±1 kredit per 1 GB)
// =========================
import { Zip, ZipPassThrough } from 'fflate'
import { asJpg, isHeicUrl } from './albumUpload.js'

const nPART = 300 * 1024 * 1024
const vLABEL = { KELUARGA: 'Keluarga', TEMAN: 'Teman' }

const safe = (s) => String(s || '').replace(/[^A-Za-z0-9 _-]/g, '').trim().slice(0, 30) || 'tamu'

function fileName(p) {
  const sExt = isHeicUrl(p.Url) ? 'jpg' : p.Url.split('.').pop().toLowerCase()
  const d = p.CreatedAt ? new Date(p.CreatedAt) : null
  const sTime = d ? `${String(d.getHours()).padStart(2, '0')}${String(d.getMinutes()).padStart(2, '0')}` : '0000'
  return `${String(p.PhotoId).padStart(4, '0')}_${sTime}_${safe(p.Name)}.${sExt}`
}

function saveBlob(vBlob, sName) {
  const sUrl = URL.createObjectURL(vBlob)
  const a = document.createElement('a')
  a.href = sUrl; a.download = sName
  document.body.appendChild(a); a.click(); a.remove()
  setTimeout(() => URL.revokeObjectURL(sUrl), 5000)
}

async function fetchPhoto(sUrl) {
  for (let i = 0; i < 3; i += 1) {
    try {
      const r = await fetch(sUrl, { mode: 'cors' })
      if (r.ok) return new Uint8Array(await r.arrayBuffer())
    } catch { /* coba lagi */ }
    await new Promise((res) => setTimeout(res, 1000 * (i + 1)))
  }
  return null
}

// Satu arsip ZIP; fnWrite(chunk) dipanggil berurutan; selesai -> Promise resolve
function openZip(fnWrite) {
  let pChain = Promise.resolve()
  let fnDone
  const pDone = new Promise((r) => { fnDone = r })
  const z = new Zip((err, chunk, bFinal) => {
    if (err) throw err
    pChain = pChain.then(() => fnWrite(chunk))
    if (bFinal) pChain.then(fnDone)
  })
  return {
    add(sName, aBytes) {
      const f = new ZipPassThrough(sName)
      z.add(f)
      f.push(aBytes, true)
    },
    end() { z.end(); return pDone },
    wait: () => pChain,
  }
}

/**
 * aPhotos: foto satu kelompok (yang tampil). onProgress(nDone, nTotal, nFail).
 * Mengembalikan { nOk, nFail, nParts }.
 */
export async function downloadAlbumZip(aPhotos, sGroup, onProgress = () => {}) {
  const sBase = `Album-${vLABEL[sGroup] || sGroup}`
  let nOk = 0
  let nFail = 0
  // Mode 1: tulis langsung ke disk (satu file)
  if (typeof window.showSaveFilePicker === 'function') {
    let vHandle
    try {
      vHandle = await window.showSaveFilePicker({ suggestedName: `${sBase}.zip`, types: [{ description: 'ZIP', accept: { 'application/zip': ['.zip'] } }] })
    } catch (e) {
      if (e?.name === 'AbortError') return null   // admin membatalkan dialog simpan
      vHandle = null
    }
    if (vHandle) {
      const vOut = await vHandle.createWritable()
      const z = openZip((chunk) => vOut.write(chunk))
      for (const p of aPhotos) {
        const a = await fetchPhoto(asJpg(p.Url))
        if (a) { z.add(fileName(p), a); nOk += 1 } else nFail += 1
        await z.wait()
        onProgress(nOk + nFail, aPhotos.length, nFail)
      }
      await z.end()
      await vOut.close()
      return { nOk, nFail, nParts: 1 }
    }
  }
  // Mode 2: pecah per ±300 MB di memori
  let nPart = 0
  let aChunks = []
  let nSize = 0
  let z = null
  const start = () => { aChunks = []; nSize = 0; z = openZip((c) => { aChunks.push(c) }) }
  const finish = async (bLast) => {
    await z.end()
    nPart += 1
    const bSplit = nPart > 1 || !bLast
    saveBlob(new Blob(aChunks, { type: 'application/zip' }), bSplit ? `${sBase}-${nPart}.zip` : `${sBase}.zip`)
  }
  start()
  for (let i = 0; i < aPhotos.length; i += 1) {
    const a = await fetchPhoto(asJpg(aPhotos[i].Url))
    if (a) { z.add(fileName(aPhotos[i]), a); nOk += 1; nSize += a.length } else nFail += 1
    onProgress(i + 1, aPhotos.length, nFail)
    if (nSize >= nPART && i < aPhotos.length - 1) { await finish(false); start() }
  }
  await finish(true)
  return { nOk, nFail, nParts: nPart }
}
