import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

const API_PROXY = {
  '/api': 'http://localhost:5001',
}

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5175,
    proxy: API_PROXY,
  },
  // `npm run preview` serves the production build locally with the same API
  // proxy, so production behaviour can be smoke-tested before deploying.
  preview: {
    port: 5175,
    proxy: API_PROXY,
  },
})
