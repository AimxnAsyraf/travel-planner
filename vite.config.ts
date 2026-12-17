/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import preact from '@preact/preset-vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    preact(),
    VitePWA({
      registerType: 'autoUpdate',
      manifest: {
        name: 'Perjalanan Chengdu',
        short_name: 'Chengdu',
        theme_color: '#C8102E',
        background_color: '#FBF6EE',
        display: 'standalone',
        icons: [],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html}'],
        runtimeCaching: [
          { urlPattern: ({ url }) => url.pathname === '/api/snapshot', handler: 'NetworkFirst', options: { cacheName: 'snapshot', networkTimeoutSeconds: 8 } },
        ],
      },
    }),
  ],
  test: {
    environment: 'jsdom',
    include: ['tests/**/*.test.{ts,tsx}'],
  },
});
