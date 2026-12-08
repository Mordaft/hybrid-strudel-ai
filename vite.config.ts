import { defineConfig } from 'vite';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icons/icon.svg'],
      manifest: {
        name: 'STRUDEL AI // Hybrid Groovebox',
        short_name: 'Strudel AI',
        description:
          'Local-first AI hybrid groovebox powered by Strudel & Superdough with Dexie sample library, local workspace, dynamic DSP/Visual plugins, and universal Web MIDI.',
        theme_color: '#11151c',
        background_color: '#0b0e13',
        display: 'standalone',
        orientation: 'landscape',
        icons: [
          {
            src: 'icons/icon.svg',
            sizes: 'any',
            type: 'image/svg+xml',
            purpose: 'any maskable',
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,woff2,json,wav,ogg,mp3}'],
        maximumFileSizeToCacheInBytes: 8 * 1024 * 1024,
      },
    }),
  ],
  build: {
    target: 'esnext',
  },
  worker: {
    format: 'es',
  },
});
