// =========================
// API CLIENT
// Semua request ke "/api/..." (alamat yang sama dengan frontend).
// - Laptop : diteruskan Vite ke backend lokal (vite.config.js)
// - Vercel : diteruskan ke backend lewat rewrite (vercel.json)
// Cookie sesi (httpOnly) ikut terkirim otomatis.
// =========================

export class ApiError extends Error {
  constructor(sMessage, nHttp, aData) {
    super(sMessage)
    this.nHttp = nHttp
    this.aData = aData
  }
}

// Dipanggil AuthContext: tangani sesi habis (401)
const vHooks = { onUnauthorized: null }
export function setApiHooks({ onUnauthorized }) {
  vHooks.onUnauthorized = onUnauthorized
}

export async function apiFetch(sPath, { sMethod = 'GET', vBody, bSkipAuthRedirect = false } = {}) {
  const vHeaders = { 'X-MUD-Client': 'web' }
  if (vBody !== undefined) vHeaders['Content-Type'] = 'application/json'

  let vResponse
  try {
    vResponse = await fetch(`/api${sPath}`, {
      method: sMethod,
      headers: vHeaders,
      body: vBody !== undefined ? JSON.stringify(vBody) : undefined,
      credentials: 'include',
    })
  } catch {
    throw new ApiError('Tidak dapat terhubung ke server. Periksa koneksi internet.', 0, null)
  }

  let vJson = null
  try {
    vJson = await vResponse.json()
  } catch {
    throw new ApiError(`Respons server tidak terduga (${vResponse.status})`, vResponse.status, null)
  }

  if (vResponse.status === 401 && !bSkipAuthRedirect) vHooks.onUnauthorized?.(vJson?.Message)
  if (!vResponse.ok || vJson?.Status !== 1) {
    throw new ApiError(vJson?.Message || 'Permintaan gagal', vResponse.status, vJson?.Data ?? null)
  }
  return vJson.Data
}

// Unduh file (Excel / JSON). Error dari server tetap berupa JSON {Status, Message}.
export async function apiDownload(sPath, sFallbackName = 'download') {
  let vResponse
  try {
    vResponse = await fetch(`/api${sPath}`, { headers: { 'X-MUD-Client': 'web' }, credentials: 'include' })
  } catch {
    throw new ApiError('Tidak dapat terhubung ke server. Periksa koneksi internet.', 0, null)
  }
  // Berkas sukses selalu membawa Content-Disposition; tanpa itu berarti balasan error JSON
  const sDisp = vResponse.headers.get('Content-Disposition') || ''
  if (!vResponse.ok || !sDisp) {
    let vJson = null
    try {
      vJson = await vResponse.json()
    } catch {
      /* bukan JSON */
    }
    if (vResponse.status === 401) vHooks.onUnauthorized?.(vJson?.Message)
    throw new ApiError(vJson?.Message || `Unduhan gagal (${vResponse.status})`, vResponse.status, null)
  }
  const sName = /filename="?([^";]+)"?/.exec(sDisp)?.[1] || sFallbackName
  const vUrl = URL.createObjectURL(await vResponse.blob())
  const vLink = document.createElement('a')
  vLink.href = vUrl
  vLink.download = sName
  document.body.appendChild(vLink)
  vLink.click()
  vLink.remove()
  setTimeout(() => URL.revokeObjectURL(vUrl), 2000)
}
