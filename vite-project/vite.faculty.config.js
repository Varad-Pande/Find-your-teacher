import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// Serve faculty.html at http://localhost:5174/
const facultyIndexPlugin = () => ({
  name: 'faculty-root-rewrite',
  configureServer(server) {
    server.middlewares.use((req, _res, next) => {
      if (req.url === '/' || req.url === '/index.html') {
        req.url = '/faculty.html';
      }
      next();
    });
  },
});

export default defineConfig({
  cacheDir: 'node_modules/.vite-faculty',
  plugins: [react(), facultyIndexPlugin()],
  server: {
    port: 5174,
    strictPort: true,
    proxy: {
      '/api': {
        target: 'http://localhost:3001',
        changeOrigin: true,
        secure: false,
      },
    },
  },
  build: {
    outDir: 'dist-faculty',
    rollupOptions: {
      input: 'faculty.html',
    },
  },
});
