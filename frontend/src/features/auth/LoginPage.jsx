// =========================
// LOGIN ADMIN (/admin/login). Tidak ada tautan ke halaman ini dari undangan tamu.
// =========================
import { useState } from 'react'
import { Eye, EyeOff, LogIn } from 'lucide-react'
import { Navigate, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { useAuth } from '../../shared/AuthContext.jsx'
import { Btn, Field, Input, Monogram } from '../../shared/ui.jsx'

const vREASON = { expired: 'Sesi habis. Silakan login lagi.', idle: 'Anda keluar otomatis karena 30 menit tidak aktif.' }

export default function LoginPage() {
  const { vUser, login } = useAuth()
  const vNavigate = useNavigate()
  const vLocation = useLocation()
  const [vParams] = useSearchParams()
  const [sUser, setUser] = useState('')
  const [sPass, setPass] = useState('')
  const [bShow, setShow] = useState(false)
  const [sError, setError] = useState('')
  const [bBusy, setBusy] = useState(false)

  if (vUser) return <Navigate to="/admin/overview" replace />

  const submit = async (e) => {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      await login(sUser, sPass)
      vNavigate(vLocation.state?.sFrom || '/admin/overview', { replace: true })
    } catch (vError) {
      setError(vError.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="grid min-h-full place-items-center bg-slate-100 p-4">
      <form onSubmit={submit} className="w-full max-w-sm rounded-3xl border border-slate-200 bg-white p-7 shadow-xl">
        <Monogram nSize={56} className="mx-auto" />
        <h1 className="mt-4 text-center text-xl font-semibold text-slate-900">Admin Undangan</h1>
        <p className="mt-1 text-center text-xs text-slate-500">Khusus Anti & Asep</p>
        {vParams.get('reason') && <p className="mt-4 rounded-xl bg-amber-50 p-3 text-xs text-amber-800">{vREASON[vParams.get('reason')] || ''}</p>}
        <div className="mt-5 space-y-3">
          <Field sLabel="Username">
            <Input value={sUser} onChange={(e) => setUser(e.target.value)} autoComplete="username" autoCapitalize="none" required />
          </Field>
          <Field sLabel="Password">
            <div className="relative">
              <Input type={bShow ? 'text' : 'password'} value={sPass} onChange={(e) => setPass(e.target.value)} autoComplete="current-password" required />
              <button type="button" onClick={() => setShow(!bShow)} className="absolute inset-y-0 right-2 grid w-9 place-items-center text-slate-400" aria-label={bShow ? 'Sembunyikan password' : 'Tampilkan password'}>
                {bShow ? <EyeOff size={17} /> : <Eye size={17} />}
              </button>
            </div>
          </Field>
        </div>
        {sError && <p role="alert" className="mt-3 rounded-xl bg-red-50 p-3 text-xs text-red-700">{sError}</p>}
        <Btn v="dark" type="submit" className="mt-5 w-full" disabled={bBusy}>
          <LogIn size={16} />
          {bBusy ? 'Memeriksa…' : 'Masuk'}
        </Btn>
      </form>
    </div>
  )
}
