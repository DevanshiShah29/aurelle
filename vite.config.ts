import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import { SECURITY_HEADERS } from './server/security.mjs'

/**
 * Resolve the public origin at build time so canonical and social-preview URLs
 * point at the real deployment. Vercel exposes both variables automatically;
 * VITE_SITE_URL can override them (for a custom domain or local builds).
 */
function siteUrlPlugin(): Plugin {
  const rawConfigured = process.env.VITE_SITE_URL?.trim()
  const raw =
    (rawConfigured
      ? /^https?:\/\//i.test(rawConfigured)
        ? rawConfigured
        : `https://${rawConfigured}`
      : '') ||
    (process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : '') ||
    (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : '') ||
    'http://localhost:4173'
  const siteUrl = raw.replace(/\/+$/, '')

  return {
    name: 'aurelle-site-url',
    transformIndexHtml(html) {
      return html.replaceAll('__SITE_URL__', siteUrl)
    },
  }
}

export default defineConfig({
  plugins: [react(), siteUrlPlugin()],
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
    headers: { ...SECURITY_HEADERS },
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:8787',
        changeOrigin: false,
      },
    },
  },
  preview: {
    port: 4173,
    strictPort: true,
    headers: { ...SECURITY_HEADERS },
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:8787',
        changeOrigin: false,
      },
    },
  },
})
