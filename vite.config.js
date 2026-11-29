// vite.config.js
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { resolve } from 'path';

export default defineConfig(() => {
  return {
    base: '/dist/',
    publicDir: false,
    plugins: [react()],
    build: {
      emptyOutDir: true,
      outDir: 'public/dist',
      minify: false,
      rollupOptions: {
        input: {
          public: resolve(__dirname, 'src/entries/public.jsx'),
          web: resolve(__dirname, 'src/entries/web.jsx'),
          student: resolve(__dirname, 'src/entries/student.jsx'),
          advisor: resolve(__dirname, 'src/entries/advisor.jsx'),
        },
        output: {
          entryFileNames: 'js/[name].js',
          chunkFileNames: 'js/[name].js',
          assetFileNames: (assetInfo) => {
            if (assetInfo.name && assetInfo.name.endsWith('.css')) {
              return 'css/[name][extname]';
            }
            return `assets/[name]-[hash][extname]`;
          },
        },
      },
    },
    server: {
      port: 3000,
      proxy: {
        '/api': 'http://localhost:4000',
        '/healthz': 'http://localhost:4000',
      },
    },
  };
});
