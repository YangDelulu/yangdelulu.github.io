import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { publicGameData } from './scripts/public-game-data.ts'

export default defineConfig({
  plugins: [react(), publicGameData()],
})
