// =========================
// SALIN TEKS (clipboard) dengan cadangan untuk browser lama / non-HTTPS
// =========================
export async function copyText(sText, toast, sWhat = 'Teks') {
  try {
    await navigator.clipboard.writeText(sText)
    toast?.success(`${sWhat} disalin`)
    return true
  } catch {
    const vArea = document.createElement('textarea')
    vArea.value = sText
    vArea.style.position = 'fixed'
    vArea.style.opacity = '0'
    document.body.appendChild(vArea)
    vArea.select()
    let bOk = false
    try {
      bOk = document.execCommand('copy')
    } catch {
      bOk = false
    }
    vArea.remove()
    if (bOk) toast?.success(`${sWhat} disalin`)
    else toast?.error('Browser menolak menyalin. Tekan lama lalu salin manual.')
    return bOk
  }
}
