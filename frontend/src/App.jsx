// =========================
// ROUTING UTAMA
// - /inv/:sToken      : undangan tamu (publik)
// - /album[/:sToken]  : album foto tamu (unggah dari HP, publik)
// - /admin/login      : login admin
// - /admin/...        : dashboard admin (wajib login, dimuat terpisah: AdminApp.jsx)
// - Gerbang admin     : perangkat yang belum didaftarkan (/admin#k=KUNCI) hanya melihat halaman biasa,
//                       kode admin tidak diunduh sama sekali
// =========================
import { lazy, Suspense, useEffect, useState } from 'react'
import { Route, Routes } from 'react-router-dom'
import InvitationPage from './features/invitation/InvitationPage.jsx'

// Dashboard admin dimuat terpisah: tamu hanya mengunduh kode undangan (lebih cepat dibuka)
const AdminApp = lazy(() => import('./AdminApp.jsx'))
// Album foto tamu (QR meja / link undangan): dimuat terpisah
const AlbumPage = lazy(() => import('./features/album/AlbumPage.jsx'))
const AlbumRoute = () => <Suspense fallback={<div className="min-h-full bg-[#050a14]" />}><AlbumPage /></Suspense>

function NotInvited() {
  return (
    <div className="grid min-h-full place-items-center bg-[#050a14] p-8 text-center font-jakarta text-white">
      <div>
        <p className="font-display text-3xl font-bold">Undangan Digital</p>
        <p className="mt-2 text-sm text-slate-300">Silakan buka link undangan pribadi yang dikirim lewat WhatsApp.</p>
      </div>
    </div>
  )
}

async function gateCall(sMethod, vBody) {
  const vRes = await fetch('/api/auth/gate', {
    method: sMethod, credentials: 'include',
    headers: { 'Content-Type': 'application/json', 'X-MUD-Client': 'web' },
    ...(vBody ? { body: JSON.stringify(vBody) } : {}),
  })
  const vJson = await vRes.json().catch(() => ({}))
  return Boolean(vRes.ok && vJson?.Data?.Open)
}

// Kunci dibaca dari #k=... (bagian setelah # tidak pernah dikirim ke server / tercatat di log)
function AdminGate() {
  const [sState, setState] = useState('check')
  useEffect(() => {
    let bAlive = true
    const check = () => {
      const sKey = new URLSearchParams(window.location.hash.slice(1)).get('k')
      if (sKey) window.history.replaceState(null, '', window.location.pathname + window.location.search)
      ;(sKey ? gateCall('POST', { key: sKey }) : gateCall('GET'))
        .catch(() => false)
        .then((bOpen) => bAlive && setState(bOpen ? 'open' : 'closed'))
    }
    check()
    // Link #k=... ditempel saat halaman sudah terbuka (browser tidak memuat ulang untuk perubahan #)
    window.addEventListener('hashchange', check)
    return () => { bAlive = false; window.removeEventListener('hashchange', check) }
  }, [])
  if (sState === 'check') return <div className="min-h-full bg-[#050a14]" />
  if (sState === 'closed') return <NotInvited />
  return <Suspense fallback={<div className="p-10 text-center text-sm text-slate-500">Memuat…</div>}><AdminApp /></Suspense>
}

export default function App() {
  return (
    <Routes>
      {/* Undangan tamu: tanpa AuthProvider (tidak memeriksa sesi admin) */}
      <Route path="/inv/:sToken" element={<InvitationPage />} />
      <Route path="/album" element={<AlbumRoute />} />
      <Route path="/album/:sToken" element={<AlbumRoute />} />
      <Route path="/" element={<NotInvited />} />

      <Route path="/admin/*" element={<AdminGate />} />
      <Route path="*" element={<NotInvited />} />
    </Routes>
  )
}
