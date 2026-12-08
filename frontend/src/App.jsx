// =========================
// ROUTING UTAMA
// - /inv/:sToken      : undangan tamu (publik)
// - /admin/login      : login admin
// - /admin/...        : dashboard admin (wajib login, dimuat terpisah: AdminApp.jsx)
// =========================
import { lazy, Suspense } from 'react'
import { Route, Routes } from 'react-router-dom'
import InvitationPage from './features/invitation/InvitationPage.jsx'

// Dashboard admin dimuat terpisah: tamu hanya mengunduh kode undangan (lebih cepat dibuka)
const AdminApp = lazy(() => import('./AdminApp.jsx'))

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

export default function App() {
  return (
    <Routes>
      {/* Undangan tamu: tanpa AuthProvider (tidak memeriksa sesi admin) */}
      <Route path="/inv/:sToken" element={<InvitationPage />} />
      <Route path="/" element={<NotInvited />} />

      <Route path="/admin/*" element={<Suspense fallback={<div className="p-10 text-center text-sm text-slate-500">Memuat…</div>}><AdminApp /></Suspense>} />
      <Route path="*" element={<NotInvited />} />
    </Routes>
  )
}
