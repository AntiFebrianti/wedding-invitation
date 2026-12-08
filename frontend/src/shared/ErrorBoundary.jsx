// Penangkap error tampilan: tampilkan pesan + tombol muat ulang, bukan layar putih
import { Component } from 'react'

export default class ErrorBoundary extends Component {
  constructor(vProps) {
    super(vProps)
    this.state = { vError: null }
  }

  static getDerivedStateFromError(vError) {
    return { vError }
  }

  componentDidCatch(vError, vInfo) {
    console.error('UI error', vError, vInfo)
  }

  render() {
    if (!this.state.vError) return this.props.children
    return (
      <div className="grid min-h-full place-items-center p-6 text-center">
        <div>
          <p className="text-base font-semibold text-slate-900">Terjadi kesalahan tampilan</p>
          <p className="mt-1 text-sm text-slate-500">Silakan muat ulang halaman.</p>
          <button onClick={() => window.location.reload()} className="mt-4 rounded-xl bg-slate-900 px-4 py-2 text-sm font-medium text-white">
            Muat ulang
          </button>
        </div>
      </div>
    )
  }
}
