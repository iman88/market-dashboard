import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    // host:true binds 0.0.0.0 instead of just localhost, required for the
    // dev server to be reachable from outside its container (e.g. Docker).
    host: true,
    // Docker Desktop on Windows/Mac doesn't reliably forward native
    // filesystem change events through a bind mount, so chokidar's default
    // watcher can miss edits entirely — polling is the standard workaround.
    // Off by default (native dev doesn't need it and polling costs CPU);
    // docker-compose.yml sets VITE_USE_POLLING=true for the client container.
    watch: {
      usePolling: process.env.VITE_USE_POLLING === 'true',
    },
    proxy: {
      '/api': {
        // Overridable so the client container can reach the server
        // container by service name (http://server:4000) instead of
        // localhost, which inside a container refers to itself.
        target: process.env.VITE_PROXY_TARGET || 'http://localhost:4000',
        changeOrigin: true,
      },
    },
  },
})
