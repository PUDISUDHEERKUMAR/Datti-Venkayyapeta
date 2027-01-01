import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

// https://vite.dev/config/
export default defineConfig({
  devtools: {
    // Remove this `apply` property to enable devtools for build as well
    apply: 'serve',
  },
  plugins: [
    react(),
    VitePWA({
      registerType: 'prompt',
      includeAssets: [
        'icons/apple-touch-icon.png',
        'icons/pwa-192x192.png',
        'icons/pwa-512x512.png',
        'icons/pwa-maskable-512x512.png',
        'images/logo.png',
      ],
      manifest: {
        name: 'Mana Ooru Mana Balam',
        short_name: 'Mana Ooru',
        description:
          'Official community portal for Datti Venkayyapeta — village news, events, achievements, jobs, farmer corner, and private issue reporting.',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        orientation: 'portrait-primary',
        theme_color: '#174c35',
        background_color: '#fbf8ef',
        categories: ['community', 'government', 'news'],
        icons: [
          {
            src: '/icons/pwa-192x192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: '/icons/pwa-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: '/icons/pwa-maskable-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        cleanupOutdatedCaches: true,
        globPatterns: ['**/*.{js,css,html,png,svg,jpeg,jpg,webp,ico}'],
        globIgnores: ['**/downloads/**', '**/videos/**'],
        maximumFileSizeToCacheInBytes: 4 * 1024 * 1024,
        navigateFallback: '/index.html',
        navigateFallbackDenylist: [/^\/api\//, /^\/downloads\//],
        runtimeCaching: [
          {
            // Never cache API responses, auth tokens, admin data, or private issue photos.
            urlPattern: ({ url }) =>
              url.pathname.startsWith('/api/') ||
              url.hostname.includes('onrender.com') ||
              url.pathname.startsWith('/downloads/'),
            handler: 'NetworkOnly',
          },
        ],
      },
    }),
  ],
})
