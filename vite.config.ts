import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Relative base ensures the app works smoothly on GitHub Pages subpaths
// (https://<username>.github.io/<repo>/) and root domains alike.
export default defineConfig({
  base: './',
  plugins: [react()],
  build: {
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
