import { fileURLToPath, URL } from 'node:url'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { askPlugin } from './server/askPlugin.ts'
import { reviewPlugin } from './server/reviewPlugin.ts'

export default defineConfig({
  plugins: [react(), askPlugin(), reviewPlugin()],
  resolve: {
    alias: {
      '@data': fileURLToPath(new URL('./data', import.meta.url)),
    },
  },
})
