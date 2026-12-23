import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// Serve student.html at http://localhost:5173/
const studentIndexPlugin = () => ({
  name: 'student-root-rewrite',
  configureServer(server) {
    server.middlewares.use((req, _res, next) => {
      if (req.url === '/' || req.url === '/index.html') {
        req.url = '/student.html';
      }
      next();
    });
  },
});

export default defineConfig({
  cacheDir: 'node_modules/.vite-student',
  plugins: [react(), studentIndexPlugin()],
  server: {
    port: 5173,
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
    outDir: 'dist-student',
    rollupOptions: {
      input: 'student.html',
    },
  },
});
