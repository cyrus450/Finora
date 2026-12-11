import { defineConfig, loadEnv } from 'vite'
import { fileURLToPath } from 'node:url'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
const root = fileURLToPath(new URL('..', import.meta.url))
export default defineConfig(({ mode }) => {
  const settings = loadEnv(mode, root, '')
  const origin = new URL(process.env.APP_ORIGIN || settings.APP_ORIGIN || 'http://127.0.0.1:5173')
  return {
    plugins: [react(), tailwindcss()],
    server: {
      host: '127.0.0.1',
      port: Number(origin.port || 5173),
      strictPort: true,
      proxy: {
        '/api': { target: 'http://127.0.0.1:' + (process.env.PORT || settings.PORT || 4100) },
      },
    },
    build: {
      rollupOptions: {
        output: {
          manualChunks: {
            charts: ['recharts'],
            navigation: ['react-dom', 'react-router-dom'],
            motion: ['motion/react'],
          },
        },
      },
    },
  }
})
