import { copyFileSync, existsSync } from 'node:fs'
import { resolve } from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

/**
 * The app is deployed at the domain root (`/`) locally, in the Android app and
 * on Vercel, but GitHub Pages serves project sites from a sub-path such as
 * `/LAZY/`. Set `VITE_BASE_PATH=/LAZY/` at build time to move every asset,
 * route and the service worker under that folder. The value is normalised to
 * always start and end with a slash.
 */
function resolveBasePath(raw: string | undefined): string {
  const value = (raw ?? '').trim()
  if (!value || value === '/') return '/'
  const withLeading = value.startsWith('/') ? value : `/${value}`
  return withLeading.endsWith('/') ? withLeading : `${withLeading}/`
}

/**
 * GitHub Pages has no server-side rewrite for single-page-app routes. Copying
 * `index.html` to `404.html` lets a direct visit to `/LAZY/documents` load the
 * app (GitHub serves 404.html), and React Router then shows the right page.
 */
function copyIndexTo404(): Plugin {
  let outDir = 'dist'

  return {
    name: 'study-ai-copy-index-to-404',
    apply: 'build',
    configResolved(config) {
      outDir = resolve(config.root, config.build.outDir)
    },
    closeBundle() {
      const indexFile = resolve(outDir, 'index.html')
      if (existsSync(indexFile)) {
        copyFileSync(indexFile, resolve(outDir, '404.html'))
      }
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  base: resolveBasePath(process.env.VITE_BASE_PATH),
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      // "prompt" keeps an open lesson safe: a new service worker waits until
      // the student clicks "Reload now" in PwaUpdatePrompt.
      registerType: 'prompt',
      // Registration happens in PwaUpdatePrompt via `virtual:pwa-register/react`
      // so we can show update / offline-ready toasts.
      injectRegister: null,
      // Extra shell files that are not listed in the manifest. The manifest
      // itself and its icons are added to the precache automatically.
      includeAssets: ['favicon.svg', 'icons/apple-touch-icon.png'],
      manifest: {
        // Relative URLs keep the manifest working at `/` and at `/LAZY/`.
        id: './',
        name: 'Study.AI — Learn one step at a time',
        short_name: 'Study.AI',
        description:
          'An AI tutor that teaches step by step, with a visual whiteboard, voice conversation and your own study material.',
        lang: 'en',
        start_url: './',
        scope: './',
        display: 'standalone',
        orientation: 'any',
        theme_color: '#0f172a',
        background_color: '#f7f8f5',
        categories: ['education', 'productivity'],
        icons: [
          {
            src: 'icons/icon-192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: 'icons/icon-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: 'icons/icon-maskable-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        // Cache the built app shell so it opens without a connection. Only
        // bundle files are matched here: the web manifest and its icons are
        // added from the manifest config, and includeAssets adds the rest.
        globPatterns: ['**/*.{js,css,html,ico}'],
        // 404.html is only a hosting fallback; index.html is the real shell.
        globIgnores: ['**/404.html'],
        navigateFallback: 'index.html',
        cleanupOutdatedCaches: true,
        runtimeCaching: [
          {
            // Google Fonts stylesheet (small, may change).
            urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
            handler: 'StaleWhileRevalidate',
            options: {
              cacheName: 'study-ai-google-fonts-stylesheets',
            },
          },
          {
            // Font files never change, so keep them for a year.
            urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'study-ai-google-fonts-webfonts',
              expiration: {
                maxEntries: 30,
                maxAgeSeconds: 60 * 60 * 24 * 365,
              },
              cacheableResponse: {
                statuses: [0, 200],
              },
            },
          },
        ],
      },
    }),
    copyIndexTo404(),
  ],
})
