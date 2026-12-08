// =========================
// KERANGKA DASHBOARD ADMIN: sidebar (laptop) / tab geser (HP) + konten
// =========================
import { LogOut } from 'lucide-react'
import { NavLink, Outlet } from 'react-router-dom'
import { useAuth } from './AuthContext.jsx'
import { aMENU } from './menu.js'
import { Monogram } from './ui.jsx'

export default function AppLayout() {
  const { vUser, logout } = useAuth()
  const sItem = ({ isActive }) =>
    `flex items-center gap-3 whitespace-nowrap rounded-xl px-3 py-2.5 text-sm font-medium transition ${isActive ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'}`

  return (
    <div className="min-h-full lg:grid lg:grid-cols-[248px_1fr]">
      <aside className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur lg:h-screen lg:border-b-0 lg:border-r">
        <div className="flex items-center justify-between gap-3 px-4 py-3 lg:px-5 lg:py-5">
          <div className="flex items-center gap-2.5">
            <Monogram nSize={36} />
            <div>
              <p className="text-sm font-semibold text-slate-900">Admin Undangan</p>
              <p className="text-[11px] text-slate-500">Halo, {vUser?.DisplayName || vUser?.Username}</p>
            </div>
          </div>
          <button onClick={() => logout()} className="flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium text-slate-500 hover:bg-red-50 hover:text-red-600 lg:hidden" aria-label="Keluar">
            <LogOut size={15} />
            Keluar
          </button>
        </div>
        <nav className="flex gap-1 overflow-x-auto px-3 pb-3 lg:flex-col lg:px-4" aria-label="Menu admin">
          {aMENU.map(({ sCode, sPath, sLabel, vIcon: Icon }) => (
            <NavLink key={sCode} to={sPath} className={sItem} title={sCode}>
              <Icon size={17} />
              {sLabel}
            </NavLink>
          ))}
        </nav>
        <button onClick={() => logout()} className="absolute bottom-5 left-4 right-4 hidden items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-500 hover:bg-red-50 hover:text-red-600 lg:flex">
          <LogOut size={16} />
          Keluar
        </button>
      </aside>
      <main className="mx-auto w-full max-w-6xl p-4 pb-16 sm:p-6 lg:p-8">
        <Outlet />
      </main>
    </div>
  )
}

export function PageHead({ sTitle, sSub, vRight }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">{sTitle}</h1>
        {sSub && <p className="mt-1 text-sm text-slate-500">{sSub}</p>}
      </div>
      {vRight}
    </div>
  )
}
