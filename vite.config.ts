import { fileURLToPath, URL } from 'node:url'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { askPlugin } from './server/askPlugin.ts'
import { reviewPlugin } from './server/reviewPlugin.ts'

export default defineConfig({
  // Relative asset paths, so the built site works wherever it is hosted (GitHub Pages serves it from /cell-atlas/).
  base: './',
  plugins: [react(), askPlugin(), reviewPlugin()],
  resolve: {
    alias: {
      '@data': fileURLToPath(new URL('./data', import.meta.url)),
    },
  },
})
