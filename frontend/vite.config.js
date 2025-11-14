// W:\Capstone\project\frontend\vite.config.js
// --- THE FINAL, CORRECT CONFIG ---

import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { nodePolyfills } from 'vite-plugin-node-polyfills'

// https://vitejs.dev/config/
export default defineConfig({
  // This line explicitly tells Vite to serve
  // files from the 'public' folder.
  publicDir: 'public', 

  plugins: [
    react(),
    nodePolyfills()
  ],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:3000',
        changeOrigin: true,
        secure: false,
      }
    },
    allowedHosts: true
  }
})