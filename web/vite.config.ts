import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { fileURLToPath } from 'node:url'

// pack serves the built UI at / and its files under /assets; `npm run dev` proxies the API, the
// sign-in and the protocol paths to a running pack: PACK_URL=http://127.0.0.1:8091 npm run dev
const pack = process.env.PACK_URL ?? 'http://127.0.0.1:8091'
const proxied = ['/api', '/auth', '/epm.json', '/p/', '/dl/']

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    assetsInlineLimit: 0,
    modulePreload: { polyfill: false },
    chunkSizeWarningLimit: 900,
  },
  server: {
    // docs/protocol.md is imported raw from one level up
    fs: { allow: ['..'] },
    proxy: Object.fromEntries(proxied.map((p) => [p, { target: pack, changeOrigin: false }])),
  },
})
