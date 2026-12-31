import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { travel } from './scripts/travel.mjs'

export default defineConfig({
  plugins: [react(), travel()],
  base: '/',
})
