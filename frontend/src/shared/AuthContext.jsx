// =========================
// STATUS LOGIN ADMIN + IDLE TIMEOUT 30 MENIT
// - Logout otomatis setelah 30 menit tanpa aktivitas (sama dengan masa berlaku sesi server)
// - Selama admin aktif, sesi server diperpanjang (ping /auth/me tiap 5 menit)
// =========================
import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { apiFetch, setApiHooks } from './api.service.js'

const nIDLE_LOGOUT_MS = 30 * 60 * 1000
const nKEEPALIVE_MS = 5 * 60 * 1000

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const vNavigate = useNavigate()
  const [vUser, setUser] = useState(undefined) // undefined = sedang dicek, null = belum login
  const dLastActivity = useRef(Date.now())
  const bLoggedIn = useRef(false)
  bLoggedIn.current = Boolean(vUser)

  const clearSession = useCallback(
    (sReason) => {
      setUser(null)
      vNavigate(sReason ? `/admin/login?reason=${sReason}` : '/admin/login', { replace: true })
    },
    [vNavigate],
  )

  useEffect(() => {
    setApiHooks({
      onUnauthorized: () => {
        if (bLoggedIn.current) clearSession('expired')
      },
    })
  }, [clearSession])

  // Cek sesi saat dashboard dibuka
  useEffect(() => {
    apiFetch('/auth/me', { bSkipAuthRedirect: true })
      .then(setUser)
      .catch(() => setUser(null))
  }, [])

  const login = useCallback(async (sUsername, sPassword) => {
    const vData = await apiFetch('/auth/login', {
      sMethod: 'POST',
      vBody: { username: sUsername, password: sPassword },
      bSkipAuthRedirect: true,
    })
    dLastActivity.current = Date.now()
    setUser(vData)
    return vData
  }, [])

  const logout = useCallback(
    async (sReason) => {
      try {
        await apiFetch('/auth/logout', { sMethod: 'POST', bSkipAuthRedirect: true })
      } catch {
        /* sesi mungkin sudah habis */
      }
      clearSession(sReason)
    },
    [clearSession],
  )

  // Catat aktivitas + idle timeout + keep-alive
  useEffect(() => {
    if (!vUser) return undefined
    const fnMark = () => {
      dLastActivity.current = Date.now()
    }
    const aEvents = ['pointerdown', 'keydown', 'scroll', 'touchstart']
    aEvents.forEach((s) => window.addEventListener(s, fnMark, { passive: true }))
    let dLastPing = Date.now()
    const vTimer = setInterval(() => {
      const nIdle = Date.now() - dLastActivity.current
      if (nIdle >= nIDLE_LOGOUT_MS) logout('idle')
      else if (nIdle < nKEEPALIVE_MS && Date.now() - dLastPing > nKEEPALIVE_MS) {
        dLastPing = Date.now()
        apiFetch('/auth/me').catch(() => {})
      }
    }, 30 * 1000)
    return () => {
      aEvents.forEach((s) => window.removeEventListener(s, fnMark))
      clearInterval(vTimer)
    }
  }, [vUser, logout])

  return <AuthContext.Provider value={{ vUser, login, logout }}>{children}</AuthContext.Provider>
}

// eslint-disable-next-line react/only-export-components
export function useAuth() {
  return useContext(AuthContext)
}
