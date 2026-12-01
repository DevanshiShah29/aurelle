import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  // Pre-bundle the heavy, lazily-imported background remover at startup.
  // Otherwise Vite discovers it mid-session (on the first upload), re-runs the
  // dependency optimizer and invalidates the in-flight chunk URL, which shows
  // up as "Failed to fetch dynamically imported module".
  optimizeDeps: {
    include: ['@imgly/background-removal'],
  },
  server: {
    port: 4173,
    strictPort: true,
    proxy: {
      '/api': 'http://127.0.0.1:8787',
    },
  },
  preview: {
    port: 4173,
    strictPort: true,
    proxy: {
      '/api': 'http://127.0.0.1:8787',
    },
  },
})
