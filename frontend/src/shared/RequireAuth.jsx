// Penjaga halaman admin: wajib login
import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from './AuthContext.jsx'

export default function RequireAuth() {
  const { vUser } = useAuth()
  const vLocation = useLocation()
  if (vUser === undefined) {
    return <div className="flex h-full items-center justify-center text-sm text-slate-500">Memuat…</div>
  }
  if (!vUser) return <Navigate to="/admin/login" replace state={{ sFrom: vLocation.pathname }} />
  return <Outlet />
}
