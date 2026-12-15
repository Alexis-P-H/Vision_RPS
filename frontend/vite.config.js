import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    strictPort: true,
    // Permite abrir el juego desde otro PC con un túnel HTTPS de Cloudflare.
    allowedHosts: ['.trycloudflare.com'],
    // En Windows, Docker no avisa los cambios de archivos: hay que revisarlos.
    watch: { usePolling: true, interval: 300 },
    proxy: {
      '/ws': { target: process.env.BACKEND_URL ?? 'http://localhost:8000', ws: true },
    },
  },
})
