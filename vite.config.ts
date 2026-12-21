import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';
import { fileURLToPath } from 'node:url';

// GitHub Pages serves this repo from the root of `main`, so the source lives in app/.
// `npm run build` builds into dist/ and scripts/publish.mjs copies the result to the repo root.
const root = fileURLToPath(new URL('./app', import.meta.url));
const out = fileURLToPath(new URL('./dist', import.meta.url));

export default defineConfig({
  root,
  base: './',
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'prompt',
      filename: 'sw.js',
      manifestFilename: 'manifest.webmanifest',
      manifest: {
        id: './',
        name: 'BeastMode Tracker',
        short_name: 'BeastMode',
        description: 'Track workouts, nutrition, supplements and daily habits.',
        start_url: './',
        scope: './',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#0b1020',
        theme_color: '#2563eb',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,png,svg,webmanifest}'],
        globIgnores: ['service-worker.js'],
        navigateFallback: 'index.html',
        cleanupOutdatedCaches: true,
      },
    }),
  ],
  build: {
    outDir: out,
    emptyOutDir: true,
    assetsDir: 'assets',
  },
  test: {
    root: fileURLToPath(new URL('./', import.meta.url)),
    include: ['app/src/**/*.test.ts'],
    environment: 'node',
  },
});
