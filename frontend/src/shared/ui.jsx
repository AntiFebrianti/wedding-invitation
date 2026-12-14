// =========================
// KOMPONEN UI ADMIN (slate + blue, rounded-2xl)
// =========================
import { X } from 'lucide-react'
import igLogo from '../assets/icons/ig-logo.webp'
import monogramImg from '../assets/brand/monogram.webp'

const vBTN = {
  dark: 'bg-slate-900 hover:bg-blue-600 text-white shadow-sm',
  blue: 'bg-blue-600 hover:bg-blue-700 text-white shadow-md shadow-blue-600/20',
  light: 'bg-white hover:bg-slate-50 text-slate-800 border border-slate-200',
  soft: 'bg-slate-100 hover:bg-slate-200 text-slate-700',
  danger: 'bg-white hover:bg-red-50 text-red-600 border border-red-200',
  green: 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-md shadow-emerald-600/20',
}

export function Btn({ v = 'dark', bSm, className = '', children, ...vProps }) {
  return (
    <button
      type="button"
      className={`inline-flex items-center justify-center gap-2 rounded-xl font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${bSm ? 'min-h-[36px] px-3 py-2 text-xs' : 'min-h-[44px] px-4 py-2.5 text-sm'} ${vBTN[v]} ${className}`}
      {...vProps}
    >
      {children}
    </button>
  )
}

export function LinkBtn({ v = 'dark', bSm, className = '', children, ...vProps }) {
  return (
    <a
      target="_blank"
      rel="noopener noreferrer"
      className={`inline-flex items-center justify-center gap-2 rounded-xl font-medium transition-colors ${bSm ? 'px-3 py-2 text-xs' : 'min-h-[44px] px-4 py-2.5 text-sm'} ${vBTN[v]} ${className}`}
      {...vProps}
    >
      {children}
    </a>
  )
}

export const sInputCls =
  'w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/30 disabled:bg-slate-50'

export const Label = ({ children, className = '' }) => <label className={`mb-1.5 block text-xs font-medium text-slate-600 ${className}`}>{children}</label>
export const Input = (vProps) => <input className={sInputCls} {...vProps} />
export const Select = ({ children, ...vProps }) => <select className={sInputCls + ' bg-slate-50'} {...vProps}>{children}</select>
export const Textarea = ({ className = '', ...vProps }) => <textarea className={`${sInputCls} min-h-[96px] ${className}`} {...vProps} />

export function Field({ sLabel, sHint, children }) {
  return (
    <div>
      <Label>{sLabel}</Label>
      {children}
      {sHint && <p className="mt-1 text-[11px] text-slate-400">{sHint}</p>}
    </div>
  )
}

export function Card({ sTitle, sSub, vIcon: Icon, vRight, className = '', children }) {
  return (
    <div className={`rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6 ${className}`}>
      {(sTitle || vRight) && (
        <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
          <div className="flex min-w-0 flex-1 basis-56 items-start gap-3">
            {Icon && (
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-blue-50 text-blue-600">
                <Icon size={18} />
              </span>
            )}
            <div className="min-w-0">
              <h3 className="text-base font-semibold text-slate-900">{sTitle}</h3>
              {sSub && <p className="mt-0.5 text-xs text-slate-500">{sSub}</p>}
            </div>
          </div>
          {vRight}
        </div>
      )}
      {children}
    </div>
  )
}

const vBADGE = {
  blue: 'bg-blue-50 text-blue-700 border-blue-200',
  dark: 'bg-slate-900 text-white border-slate-900',
  ok: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  warn: 'bg-amber-50 text-amber-700 border-amber-200',
  bad: 'bg-red-50 text-red-700 border-red-200',
  gray: 'bg-slate-100 text-slate-600 border-slate-200',
}
export const Badge = ({ c = 'gray', children, className = '' }) => (
  <span className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${vBADGE[c]} ${className}`}>{children}</span>
)

export function Modal({ sTitle, onClose, bWide, children }) {
  return (
    <div className="fixed inset-0 z-[60] grid place-items-center bg-slate-950/60 p-4 backdrop-blur-sm" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className={`max-h-[90vh] w-full overflow-auto rounded-3xl bg-white p-6 shadow-2xl ${bWide ? 'max-w-3xl' : 'max-w-xl'}`}>
        <div className="mb-4 flex items-center justify-between gap-3">
          <h3 className="text-lg font-semibold text-slate-900">{sTitle}</h3>
          <button onClick={onClose} className="grid h-9 w-9 place-items-center rounded-full bg-slate-100 text-slate-600 hover:bg-slate-200" aria-label="Tutup">
            <X size={18} />
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}

// Pilihan 2-3 opsi berdampingan (mis. Lembut / Mati)
export function Segmented({ aOptions, sValue, onChange }) {
  return (
    <div className="grid gap-1 rounded-2xl bg-slate-100 p-1" style={{ gridTemplateColumns: `repeat(${aOptions.length}, minmax(0, 1fr))` }}>
      {aOptions.map(([sKey, sLabel]) => (
        <button key={sKey} type="button" onClick={() => onChange(sKey)} className={`rounded-xl py-2 text-sm font-medium ${sValue === sKey ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500'}`}>
          {sLabel}
        </button>
      ))}
    </div>
  )
}

export const Spinner = ({ sText = 'Memuat…' }) => <div className="py-16 text-center text-sm text-slate-500">{sText}</div>

// Monogram AA (silver, latar transparan). Rasio lebar:tinggi = 360:311
export const nMONO_RATIO = 360 / 311

// Logo monogram polos (dipakai di undangan, di atas latar gelap/foto). Tema Blush: diwarnai champagne (theme-blush.css)
export function MonogramMark({ nHeight = 56, className = '' }) {
  return (
    <img src={monogramImg} alt="Monogram Anti & Asep" width={Math.round(nHeight * nMONO_RATIO)} height={nHeight}
      className={`mono-mark drop-shadow-[0_2px_8px_rgba(0,0,0,.55)] ${className}`} draggable={false} />
  )
}

// Ikon admin: monogram silver di kotak navy (silver kurang terbaca di atas putih)
export function Monogram({ nSize = 48, className = '' }) {
  return (
    <span className={`grid shrink-0 place-items-center rounded-[28%] bg-slate-900 ${className}`} style={{ width: nSize, height: nSize }}>
      <img src={monogramImg} alt="Monogram" style={{ width: nSize * 0.72 }} draggable={false} />
    </span>
  )
}

export const IgLogo = ({ nSize = 40 }) => <img src={igLogo} width={nSize} height={nSize} alt="Instagram" className="shrink-0" />
