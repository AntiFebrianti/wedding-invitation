// =========================
// PAGER (pola myfinaa): kiri "Lihat semua (n)" / "Ringkas", kanan ‹ 1–6 dari n ›
// =========================
import { useState } from 'react'

// eslint-disable-next-line react/only-export-components
export function usePaged(aItems, nSize) {
  const [bAll, setAll] = useState(false)
  const [nPage, setPage] = useState(0)
  const nTotal = aItems.length
  const nPages = Math.max(1, Math.ceil(nTotal / nSize))
  const nCur = Math.min(nPage, nPages - 1)
  const aPage = bAll ? aItems : aItems.slice(nCur * nSize, nCur * nSize + nSize)
  const nFrom = nTotal ? nCur * nSize + 1 : 0
  const nTo = Math.min(nTotal, nCur * nSize + nSize)
  return { aPage, bAll, setAll, nCur, nPages, setPage, nFrom, nTo, nTotal, nSize, nOffset: bAll ? 0 : nCur * nSize }
}

export function PagerBar({ p, onChange, bDark }) {
  if (p.nTotal <= p.nSize) return null
  const go = (fn) => {
    fn()
    onChange?.()
  }
  const sArrow = bDark
    ? 'grid h-9 w-9 place-items-center rounded-full border border-white/25 bg-white/10 text-white hover:bg-white/20 disabled:opacity-30'
    : 'grid h-9 w-9 place-items-center rounded-full border border-slate-300 bg-white text-slate-700 hover:border-slate-900 disabled:opacity-30'
  return (
    <div className={`mt-5 flex items-center justify-between gap-3 border-t pt-4 ${bDark ? 'border-white/15' : 'border-slate-200/80'}`}>
      <button type="button" onClick={() => go(() => { p.setAll(!p.bAll); p.setPage(0) })} className={`text-xs font-semibold hover:underline ${bDark ? 'text-sky-300' : 'text-blue-600'}`}>
        {p.bAll ? 'Ringkas' : `Lihat semua (${p.nTotal})`}
      </button>
      {!p.bAll && (
        <div className="flex items-center gap-2" role="group" aria-label="Halaman">
          <button type="button" aria-label="Sebelumnya" disabled={p.nCur === 0} onClick={() => go(() => p.setPage(p.nCur - 1))} className={sArrow}>‹</button>
          <span className={`min-w-[88px] text-center text-xs tabular-nums ${bDark ? 'text-slate-200' : 'text-slate-600'}`}>
            {p.nFrom}–{p.nTo} dari {p.nTotal}
          </span>
          <button type="button" aria-label="Berikutnya" disabled={p.nCur >= p.nPages - 1} onClick={() => go(() => p.setPage(p.nCur + 1))} className={sArrow}>›</button>
        </div>
      )}
    </div>
  )
}
