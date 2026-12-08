// =========================
// HOOK MUAT DATA HALAMAN ADMIN
// const { vData, setData, bLoading, reload, act } = useLoad('/guests')
// act(fnPromise, 'Pesan sukses') -> jalankan aksi, tampilkan toast, ganti vData dengan hasil (jika ada)
// =========================
import { useCallback, useEffect, useState } from 'react'
import { apiFetch } from './api.service.js'
import { useToast } from './Toast.jsx'

export function useLoad(sPath) {
  const toast = useToast()
  const [vData, setData] = useState(null)
  const [bLoading, setLoading] = useState(true)
  const [bBusy, setBusy] = useState(false)

  const reload = useCallback(async () => {
    setLoading(true)
    try {
      setData(await apiFetch(sPath))
    } catch (vError) {
      toast.error(vError.message)
    } finally {
      setLoading(false)
    }
  }, [sPath, toast])

  useEffect(() => {
    reload()
  }, [reload])

  const act = useCallback(
    async (fnCall, sOk, bReplace = true) => {
      setBusy(true)
      try {
        const vOut = await fnCall()
        if (bReplace && vOut !== undefined && vOut !== null) setData(vOut)
        if (sOk) toast.success(sOk)
        return vOut
      } catch (vError) {
        toast.error(vError.message)
        return undefined
      } finally {
        setBusy(false)
      }
    },
    [toast],
  )

  return { vData, setData, bLoading, bBusy, reload, act }
}

// Singkatan pemanggilan API
export const api = {
  get: (sPath) => apiFetch(sPath),
  post: (sPath, vBody) => apiFetch(sPath, { sMethod: 'POST', vBody: vBody ?? {} }),
  put: (sPath, vBody) => apiFetch(sPath, { sMethod: 'PUT', vBody: vBody ?? {} }),
  patch: (sPath, vBody) => apiFetch(sPath, { sMethod: 'PATCH', vBody: vBody ?? {} }),
  del: (sPath) => apiFetch(sPath, { sMethod: 'DELETE' }),
}
