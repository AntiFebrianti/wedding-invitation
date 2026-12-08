import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import './index.css'
import App from './App.jsx'
import ErrorBoundary from './shared/ErrorBoundary.jsx'
import { ToastProvider } from './shared/Toast.jsx'

// Vite: file JS versi lama gagal dimuat setelah deploy ulang -> muat ulang sekali (bukan layar putih)
window.addEventListener('vite:preloadError', (e) => {
  if (!sessionStorage.getItem('mud-reloaded')) {
    sessionStorage.setItem('mud-reloaded', '1')
    e.preventDefault()
    window.location.reload()
  }
})

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <ErrorBoundary>
      <BrowserRouter>
        <ToastProvider>
          <App />
        </ToastProvider>
      </BrowserRouter>
    </ErrorBoundary>
  </StrictMode>,
)
