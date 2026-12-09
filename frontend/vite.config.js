// =========================
// KONFIGURASI VITE (FRONTEND UNDANGAN MYWUDINV)
// =========================
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

// Browser sebelum 2022 (Chrome < 99, Safari < 15.4, Samsung Internet < 18) mengabaikan seluruh isi @layer,
// sehingga semua gaya Tailwind hilang. Plugin ini membuka bungkus @layer pada CSS hasil build.
// Urutan aturan tetap sama (theme -> base -> components -> utilities -> CSS sendiri), jadi tampilan di
// browser modern tidak berubah.
function unwrapCssLayers(sCss) {
  let sOut = sCss.replace(/@layer\s+[\w-]+(\s*,\s*[\w-]+)*\s*;/g, '')
  let nAt
  while ((nAt = sOut.search(/@layer\s+[\w-]+\s*\{/)) !== -1) {
    const nOpen = sOut.indexOf('{', nAt)
    let nDepth = 1
    let i = nOpen + 1
    for (; i < sOut.length && nDepth; i++) {
      if (sOut[i] === '{') nDepth++
      else if (sOut[i] === '}') nDepth--
    }
    sOut = sOut.slice(0, nAt) + sOut.slice(nOpen + 1, i - 1) + sOut.slice(i)
  }
  return sOut
}

const vLegacyCss = {
  name: 'mywudinv-legacy-css',
  apply: 'build',
  generateBundle(_, vBundle) {
    for (const vFile of Object.values(vBundle)) {
      if (vFile.type === 'asset' && vFile.fileName.endsWith('.css')) vFile.source = unwrapCssLayers(String(vFile.source))
    }
  },
}

export default defineConfig({
  plugins: [react(), tailwindcss(), vLegacyCss],

  // =========================
  // BUILD: target browser lebih lama agar undangan tetap terbuka di Samsung Internet lama,
  // browser bawaan Oppo/Infinix/Vivo, UC, dan Android WebView (mis. browser di dalam WhatsApp/Instagram)
  // =========================
  build: {
    target: ['chrome87', 'edge88', 'firefox78', 'safari14'],
    cssTarget: ['chrome87', 'edge88', 'firefox78', 'safari14'],
  },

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
