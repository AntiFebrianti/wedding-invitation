// =========================
// PILIH JUMLAH YANG HADIR: daftar tarik-turun (1 2 3 4) dengan kotak ketik "jumlah lain" di baris terakhir
// Dibuat sendiri (bukan <select> bawaan HP) agar tulisan terbaca di tema gelap & kotak ketik bisa ada di dalam daftar.
// Tidak ada batas dari mempelai; tamu menentukan sendiri (batas wajar 20).
// =========================
import { useEffect, useRef, useState } from 'react'
import { Check, ChevronDown } from 'lucide-react'

export const nPAX_MAX = 20

export default function PaxPicker({ nValue, onChange }) {
  const [bOpen, setOpen] = useState(false)
  const [sTyped, setTyped] = useState(nValue > 4 ? String(nValue) : '')
  const vBox = useRef(null)

  // Tutup daftar saat menyentuh di luar
  useEffect(() => {
    if (!bOpen) return undefined
    const fn = (e) => !vBox.current?.contains(e.target) && setOpen(false)
    document.addEventListener('pointerdown', fn)
    return () => document.removeEventListener('pointerdown', fn)
  }, [bOpen])

  const pick = (n) => {
    setTyped('')
    onChange(n)
    setOpen(false)
  }
  const type = (e) => {
    const sDigits = e.target.value.replace(/\D/g, '').slice(0, 2)
    setTyped(sDigits)
    if (sDigits) onChange(Math.min(nPAX_MAX, Math.max(1, Number(sDigits))))
  }

  return (
    <div ref={vBox} className="relative">
      <p className="mb-1.5 text-left text-[11px] font-semibold text-slate-200">Jumlah yang hadir</p>
      <button type="button" onClick={() => setOpen(!bOpen)} aria-haspopup="listbox" aria-expanded={bOpen}
        className="flex w-full items-center justify-between rounded-xl border border-white/20 bg-white/15 px-3 py-2.5 text-[13px] text-white backdrop-blur-md focus:border-sky-400 focus:outline-none">
        <span><b>{nValue}</b> orang</span>
        <ChevronDown size={16} className={`transition ${bOpen ? 'rotate-180' : ''}`} />
      </button>
      {bOpen && (
        <div role="listbox" aria-label="Jumlah yang hadir" className="absolute inset-x-0 top-full z-30 mt-1 overflow-hidden rounded-xl border border-white/20 bg-slate-900 shadow-2xl">
          {[1, 2, 3, 4].map((n) => {
            const bOn = !sTyped && nValue === n
            return (
              <button key={n} type="button" role="option" aria-selected={bOn} onClick={() => pick(n)}
                className={`flex w-full items-center justify-between px-3.5 py-2.5 text-left text-[13px] ${bOn ? 'bg-blue-600/70 text-white' : 'text-slate-100 hover:bg-white/10'}`}>
                <span><b>{n}</b> orang</span>
                {bOn && <Check size={15} />}
              </button>
            )
          })}
          <div className="flex items-center gap-2 border-t border-white/15 px-3 py-2">
            <input type="text" inputMode="numeric" value={sTyped} onChange={type} placeholder="Jumlah lain" aria-label="Jumlah lain"
              onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), sTyped && setOpen(false))}
              className="w-full min-w-0 rounded-lg border border-white/20 bg-white/10 px-2.5 py-1.5 text-[13px] font-semibold text-white placeholder:font-normal placeholder:text-slate-400 focus:border-sky-400 focus:outline-none" />
            <span className="text-xs text-slate-300">orang</span>
            <button type="button" disabled={!sTyped} onClick={() => setOpen(false)} className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-40">OK</button>
          </div>
        </div>
      )}
    </div>
  )
}
