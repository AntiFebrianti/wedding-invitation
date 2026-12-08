// =========================
// KONFIGURASI VITE (FRONTEND UNDANGAN MYWUDINV)
// =========================
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],

  // =========================
  // DEV SERVER: /api diteruskan ke backend lokal (uvicorn di port 8000)
  // =========================
  server: {
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:8000',
        changeOrigin: true,
      },
    },
  },
})
