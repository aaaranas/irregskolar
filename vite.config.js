import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      // Ask before switching to a new version, so an update never reloads the page mid-task.
      registerType: 'prompt',
      includeAssets: ['favicon.svg', 'apple-touch-icon.png'],
      manifest: {
        id: '/',
        name: 'IrregSkolar',
        short_name: 'IrregSkolar',
        description: 'See which subjects you can take next and plan the terms you have left.',
        start_url: '/',
        display: 'standalone',
        theme_color: '#f0f0f1',
        background_color: '#ffffff',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      // Everything the app can load, including the map and the PDF reader, so all of it works offline.
      workbox: { globPatterns: ['**/*.{js,mjs,css,html,svg,woff2}'] },
    }),
  ],
})
