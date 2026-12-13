// =========================
// KERANGKA DASHBOARD ADMIN
// - Laptop (lg+): sidebar kiri berkelompok; tombol ☰ menciutkan jadi ikon saja (diingat di browser)
// - HP/tablet   : bar atas (☰ + judul halaman) -> menu laci dari kiri (tutup: X, Esc, ketuk latar, pilih menu)
// =========================
import { useEffect, useState } from 'react'
import { LogOut, Menu, PanelLeftClose, PanelLeftOpen, X } from 'lucide-react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from './AuthContext.jsx'
import { aMENU } from './menu.js'
import { Monogram } from './ui.jsx'

const sKEY_MINI = 'mud.navMini'
const aGROUPS = [...new Set(aMENU.map((x) => x.sGroup))]

function readMini() { try { return localStorage.getItem(sKEY_MINI) === '1' } catch { return false } }

// Daftar menu berkelompok; bMini = hanya ikon (judul kelompok jadi garis pemisah)
function NavList({ bMini = false, onPick }) {
  const sItem = ({ isActive }) =>
    `flex items-center gap-3 rounded-xl text-sm font-medium transition ${bMini ? 'justify-center px-0 py-2.5' : 'px-3 py-2.5'} ${isActive ? 'bg-slate-900 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'}`
  return (
    <nav className="space-y-4" aria-label="Menu admin">
      {aGROUPS.map((sGroup) => (
        <div key={sGroup}>
          {bMini ? <div className="mx-3 mb-2 border-t border-slate-200 first:hidden" />
            : <p className="mb-1.5 px-3 text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-400">{sGroup}</p>}
          <div className="space-y-0.5">
            {aMENU.filter((x) => x.sGroup === sGroup).map(({ sCode, sPath, sLabel, vIcon: Icon }) => (
              <NavLink key={sCode} to={sPath} onClick={onPick} className={sItem} title={bMini ? sLabel : sCode} aria-label={sLabel}>
                <Icon size={18} className="shrink-0" />
                {!bMini && <span className="truncate">{sLabel}</span>}
              </NavLink>
            ))}
          </div>
        </div>
      ))}
    </nav>
  )
}

function Brand({ vUser, bMini = false }) {
  return (
    <div className={`flex items-center gap-2.5 ${bMini ? 'justify-center' : ''}`}>
      <Monogram nSize={36} />
      {!bMini && (
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-slate-900">Admin Undangan</p>
          <p className="truncate text-[11px] text-slate-500">Halo, {vUser?.DisplayName || vUser?.Username}</p>
        </div>
      )}
    </div>
  )
}

function LogoutBtn({ onClick, bMini = false }) {
  return (
    <button onClick={onClick} title="Keluar" aria-label="Keluar"
      className={`flex w-full items-center gap-2 rounded-xl py-2.5 text-sm font-medium text-slate-500 hover:bg-red-50 hover:text-red-600 ${bMini ? 'justify-center' : 'px-3'}`}>
      <LogOut size={17} />{!bMini && 'Keluar'}
    </button>
  )
}

export default function AppLayout() {
  const { vUser, logout } = useAuth()
  const { pathname } = useLocation()
  const [bMini, setMini] = useState(readMini)
  const [bDrawer, setDrawer] = useState(false)
  const vCurrent = aMENU.find((x) => pathname.startsWith(x.sPath))

  const toggleMini = () => setMini((b) => { try { localStorage.setItem(sKEY_MINI, b ? '0' : '1') } catch { /* mode privat */ } return !b })

  // Laci HP: tutup saat pindah halaman / Esc; kunci gulir halaman di belakangnya
  useEffect(() => { setDrawer(false) }, [pathname])
  useEffect(() => {
    if (!bDrawer) return undefined
    const fn = (e) => e.key === 'Escape' && setDrawer(false)
    const sOld = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', fn)
    return () => { document.body.style.overflow = sOld; window.removeEventListener('keydown', fn) }
  }, [bDrawer])

  return (
    <div className={`min-h-full lg:grid ${bMini ? 'lg:grid-cols-[76px_1fr]' : 'lg:grid-cols-[248px_1fr]'}`}>
      {/* Bar atas (HP/tablet) */}
      <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-slate-200 bg-white/95 px-3 py-2.5 backdrop-blur lg:hidden">
        <button onClick={() => setDrawer(true)} aria-label="Buka menu" aria-expanded={bDrawer} className="grid h-10 w-10 place-items-center rounded-xl text-slate-700 hover:bg-slate-100"><Menu size={21} /></button>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[15px] font-semibold text-slate-900">{vCurrent?.sLabel || 'Admin Undangan'}</p>
          {vCurrent && <p className="truncate text-[10px] uppercase tracking-[0.14em] text-slate-400">{vCurrent.sGroup}</p>}
        </div>
        <Monogram nSize={32} />
      </header>

      {/* Laci menu (HP/tablet) */}
      <div className={`fixed inset-0 z-50 lg:hidden ${bDrawer ? '' : 'pointer-events-none'}`} aria-hidden={!bDrawer}>
        <div onClick={() => setDrawer(false)} className={`absolute inset-0 bg-slate-900/40 backdrop-blur-[2px] transition-opacity duration-200 ${bDrawer ? 'opacity-100' : 'opacity-0'}`} />
        <aside role="dialog" aria-modal="true" aria-label="Menu admin"
          className={`absolute inset-y-0 left-0 flex w-[min(84vw,300px)] flex-col bg-white shadow-2xl transition-transform duration-200 ease-out ${bDrawer ? 'translate-x-0' : '-translate-x-full'}`}>
          <div className="flex items-center justify-between gap-2 border-b border-slate-100 px-4 py-4">
            <Brand vUser={vUser} />
            <button onClick={() => setDrawer(false)} aria-label="Tutup menu" className="grid h-9 w-9 place-items-center rounded-xl text-slate-500 hover:bg-slate-100"><X size={19} /></button>
          </div>
          <div className="flex-1 overflow-y-auto px-3 py-4"><NavList onPick={() => setDrawer(false)} /></div>
          <div className="border-t border-slate-100 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]"><LogoutBtn onClick={() => logout()} /></div>
        </aside>
      </div>

      {/* Sidebar (laptop) */}
      <aside className="sticky top-0 hidden h-screen flex-col border-r border-slate-200 bg-white lg:flex">
        <div className={`flex items-center gap-2 py-5 ${bMini ? 'flex-col px-2' : 'justify-between px-5'}`}>
          <Brand vUser={vUser} bMini={bMini} />
          <button onClick={toggleMini} title={bMini ? 'Lebarkan menu' : 'Ciutkan menu'} aria-label={bMini ? 'Lebarkan menu' : 'Ciutkan menu'}
            className="grid h-9 w-9 shrink-0 place-items-center rounded-xl text-slate-500 hover:bg-slate-100 hover:text-slate-900">
            {bMini ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}
          </button>
        </div>
        <div className={`flex-1 overflow-y-auto pb-4 ${bMini ? 'px-3' : 'px-4'}`}><NavList bMini={bMini} /></div>
        <div className={`border-t border-slate-100 py-3 ${bMini ? 'px-3' : 'px-4'}`}><LogoutBtn onClick={() => logout()} bMini={bMini} /></div>
      </aside>

      <main className="mx-auto w-full min-w-0 max-w-6xl p-4 pb-16 sm:p-6 lg:p-8">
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
