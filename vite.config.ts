import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Defaults to root `/` for Cloudflare Pages (`lutongbahay.pages.dev` & custom domains)
// so nested SPA routes like `/g/<code>` resolve `/assets/*` cleanly.
// Set `VITE_BASE_PATH=./` (as in GitHub Pages workflow) for subpath hosting.
export default defineConfig({
  base: process.env.VITE_BASE_PATH || '/',
  plugins: [react()],
  build: {
    outDir: 'dist',
    chunkSizeWarningLimit: 900,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/three')) return 'three'
        },
      },
    },
  },
})
