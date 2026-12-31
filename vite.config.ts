import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { travel } from './scripts/travel.mjs'

export default defineConfig({
  plugins: [react(), travel()],
  base: '/',
  build: { manifest: true }, // scripts/draw-travel.mjs looks up the travel files in it
})
