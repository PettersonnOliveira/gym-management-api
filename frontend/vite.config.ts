import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    // Proxy API requests to the Spring Boot backend (default 8080)
    proxy: {
      '/api': {
        target: 'http://localhost:8080',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api/, ''),
      },
    },
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    rollupOptions: {
      output: {
        // Nomes previsíveis para produção, facilitando o serviço de assets estáticos
        entryFileNames: 'js/app.js',
        chunkFileNames: 'js/app.js',
        assetFileNames: 'assets/[name]-[hash][extname]',
      },
    },
  },
});
