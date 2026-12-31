import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    strictPort: true,
    // Dans Docker sous Windows, Vite ne voit pas les changements sans polling
    watch: { usePolling: process.env.VITE_POLLING === 'true' },
    // Le navigateur appelle /api, Vite transmet à Laravel (pas de souci CORS)
    proxy: { '/api': process.env.API_URL ?? 'http://127.0.0.1:8000' },
  },
})
