import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

// https://vite.dev/config/
export default defineConfig({
  base: process.env.GITHUB_PAGES ? '/asl-learn/' : '/',
  plugins: [react(), tailwindcss()],
  test: {
    environment: 'node',
  },
})
