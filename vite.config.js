import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd())

  return {
    plugins: [
      react(),
      tailwindcss(),
    ],
    server: {
      proxy: {
        [env.VITE_ES_PROXY_PREFIX]: {
          target: env.VITE_ELASTICSEARCH_URL,
          changeOrigin: true,
          rewrite: (path) =>
            path.replace(new RegExp(`^${env.VITE_ES_PROXY_PREFIX}`), ''),
        }
      }
    }
  }
})