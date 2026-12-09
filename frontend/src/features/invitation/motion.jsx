// =========================
// ANIMASI UNDANGAN: muncul saat di-scroll (sekali), foto buram -> tajam, slideshow, efek ketik
// Mati jika admin memilih "Mati" atau HP tamu mengaktifkan "kurangi gerakan".
// =========================
import { createContext, useContext, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { focusStyle } from '../../shared/media.js'

const bReduce = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches

// Konteks data undangan: { vInv, setInv, bAnim, sToken }
export const InvContext = createContext(null)
export const useInv = () => useContext(InvContext)
export const animAllowed = (sMode) => sMode !== 'OFF' && !bReduce
export const useAnim = () => useContext(InvContext)?.bAnim ?? false

export function useInView(vRef) {
  const [bSeen, setSeen] = useState(false)
  useEffect(() => {
    const vEl = vRef.current
    if (!vEl) return undefined
    if (!('IntersectionObserver' in window)) {
      setSeen(true)
      return undefined
    }
    const vIo = new IntersectionObserver(([vE]) => {
      if (vE.isIntersecting) {
        setSeen(true)
        vIo.disconnect()
      }
    }, { threshold: 0.15, rootMargin: '0px 0px -40px 0px' })
    vIo.observe(vEl)
    const nSafety = setTimeout(() => setSeen(true), 4000) // konten tidak boleh tertahan tersembunyi
    return () => {
      vIo.disconnect()
      clearTimeout(nSafety)
    }
  }, [vRef])
  return bSeen
}

export function Reveal({ children, nDelay = 0, nY = 16, nScale, className = '' }) {
  const bAnim = useAnim()
  const vRef = useRef(null)
  const bSeen = useInView(vRef)
  const vStyle = bAnim
    ? {
        transition: `opacity .65s ease ${nDelay}ms, transform .65s cubic-bezier(.2,.7,.2,1) ${nDelay}ms`,
        opacity: bSeen ? 1 : 0,
        transform: bSeen ? 'none' : nScale ? `scale(${nScale})` : `translateY(${nY}px)`,
      }
    : undefined
  return <div ref={vRef} className={className} style={vStyle}>{children}</div>
}

export function BlurImg({ src, alt = '', className = '' }) {
  const bAnim = useAnim()
  const vRef = useRef(null)
  const bSeen = useInView(vRef)
  const [bLoaded, setLoaded] = useState(false)
  const [bSharp, setSharp] = useState(false)
  useEffect(() => {
    if (vRef.current?.complete) setLoaded(true)
  }, [src])
  useEffect(() => {
    if (bLoaded && bSeen) {
      const t = setTimeout(() => setSharp(true), 150)
      return () => clearTimeout(t)
    }
    return undefined
  }, [bLoaded, bSeen])
  const vFx = bAnim ? { transition: 'filter .9s ease, transform 1.1s ease', filter: bSharp ? 'none' : 'blur(16px)', transform: bSharp ? 'scale(1)' : 'scale(1.08)' } : {}
  // Titik fokus foto (#fp=x,y) menentukan bagian yang terlihat saat dipotong bingkai
  return <img ref={vRef} src={src} alt={alt} loading="lazy" decoding="async" className={className} onLoad={() => setLoaded(true)} style={{ ...focusStyle(src), ...vFx }} />
}

// Foto bertumpuk yang berganti (crossfade) dengan zoom pelan pada foto aktif
// Foto dimuat bertahap: hanya yang sedang tampil + berikutnya (hemat kuota data tamu & bandwidth Cloudinary)
export function useProgressive(nIdx, nCount) {
  const [nUpTo, setUpTo] = useState(1)
  const nNeed = Math.min(nCount - 1, nIdx + 1)
  if (nNeed > nUpTo) setUpTo(nNeed)
  return Math.max(nUpTo, nNeed)
}

export function Slideshow({ aSrc, nMs = 5000, className = 'absolute inset-0 h-full w-full object-cover' }) {
  const bAnim = useAnim()
  const [nIdx, setIdx] = useState(0)
  const nUpTo = useProgressive(nIdx, aSrc.length)
  useEffect(() => {
    if (aSrc.length < 2) return undefined
    const t = setInterval(() => setIdx((i) => (i + 1) % aSrc.length), nMs)
    return () => clearInterval(t)
  }, [aSrc.length, nMs])
  return aSrc.slice(0, nUpTo + 1).map((sSrc, i) => (
    <img key={sSrc + i} src={sSrc} alt="" aria-hidden="true" decoding="async" style={focusStyle(sSrc)}
      className={`${className} transition-opacity duration-[1500ms] ${i === nIdx ? 'opacity-100' : 'opacity-0'} ${i === nIdx && bAnim ? 'kb' : ''}`} />
  ))
}

export function Typewriter({ sText }) {
  const bAnim = useAnim()
  const vRef = useRef(null)
  const bSeen = useInView(vRef)
  const [nShown, setShown] = useState(0)
  useEffect(() => {
    if (!bSeen || !bAnim) return undefined
    setShown(0)
    const t = setInterval(() => setShown((n) => (n >= sText.length ? (clearInterval(t), n) : n + 1)), 45)
    return () => clearInterval(t)
  }, [bSeen, bAnim, sText])
  return (
    <span ref={vRef}>
      {bAnim ? sText.slice(0, nShown) : sText}
      {bAnim && nShown < sText.length && <span className="caret" />}
    </span>
  )
}

// Overlay (lightbox / QR) dirender ke dalam bingkai HP: section kaca (backdrop-filter) mengurung position:fixed
export function InFrame({ children }) {
  const vEl = document.getElementById('phone-frame')
  return vEl ? createPortal(children, vEl) : children
}
