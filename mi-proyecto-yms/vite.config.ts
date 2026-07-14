
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
  plugins: [vue()], // ESTO TE FALTA
  server: {
    host: true,
    port: 5173
  }
})


