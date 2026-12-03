import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // `npm run dev -- --host` exposes the dev server on your Wi-Fi so you can test on a phone.
  server: { host: false },
})
