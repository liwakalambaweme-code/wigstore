import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// The master console runs on its own port, so the shop (5173) and the console (5174) never mix.
// The backend must list this address in app.cors-origins.
export default defineConfig({
  plugins: [react()],
  server: { port: 5174, strictPort: true },
  preview: { port: 5174, strictPort: true },
})
