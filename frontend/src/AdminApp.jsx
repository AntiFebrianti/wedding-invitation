// =========================
// DASHBOARD ADMIN (/admin/*): login + 11 menu MYWUDINV001-011
// Undangan Cetak dimuat terpisah (font poster, QR & PDF cukup besar, hanya diunduh saat menu dibuka)
// =========================
import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import AppLayout from './shared/AppLayout.jsx'
import { AuthProvider } from './shared/AuthContext.jsx'
import RequireAuth from './shared/RequireAuth.jsx'
import { aMENU } from './shared/menu.js'
import LoginPage from './features/auth/LoginPage.jsx'
import OverviewPage from './features/overview/OverviewPage.jsx'
import GuestsPage from './features/guests/GuestsPage.jsx'
import SendingPage from './features/sending/SendingPage.jsx'
import ContentPage from './features/content/ContentPage.jsx'
import StoriesPage from './features/stories/StoriesPage.jsx'
import GiftsPage from './features/gifts/GiftsPage.jsx'
import WishesPage from './features/wishes/WishesPage.jsx'
import SettingsPage from './features/settings/SettingsPage.jsx'
import AlbumAdminPage from './features/album/AlbumAdminPage.jsx'
import GiftLogPage from './features/giftlog/GiftLogPage.jsx'
import { Spinner } from './shared/ui.jsx'

const PrintPage = lazy(() => import('./features/print/PrintPage.jsx'))

const vPAGES = {
  '/admin/overview': <OverviewPage />,
  '/admin/guests': <GuestsPage />,
  '/admin/sending': <SendingPage />,
  '/admin/print': <Suspense fallback={<Spinner />}><PrintPage /></Suspense>,
  '/admin/content': <ContentPage />,
  '/admin/stories': <StoriesPage />,
  '/admin/gifts': <GiftsPage />,
  '/admin/wishes': <WishesPage />,
  '/admin/album': <AlbumAdminPage />,
  '/admin/giftlog': <GiftLogPage />,
  '/admin/settings': <SettingsPage />,
}

export default function AdminApp() {
  return (
    <AuthProvider>
      <AdminRoutes />
    </AuthProvider>
  )
}

function AdminRoutes() {
  return (
    <Routes>
      <Route path="login" element={<LoginPage />} />
      <Route element={<RequireAuth />}>
        <Route element={<AppLayout />}>
          <Route index element={<Navigate to="/admin/overview" replace />} />
          {aMENU.map((vItem) => (
            <Route key={vItem.sPath} path={vItem.sPath.replace('/admin/', '')} element={vPAGES[vItem.sPath]} />
          ))}
        </Route>
      </Route>
      <Route path="*" element={<Navigate to="/admin/overview" replace />} />
    </Routes>
  )
}
