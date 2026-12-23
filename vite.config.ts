import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';

const ROOT_DIR = import.meta.dirname ?? path.resolve('.');

export default defineConfig(() => {
  return {
    base: './',
    build: {
      rollupOptions: {
        input: path.resolve(ROOT_DIR, 'app.html'),
        output: {
          entryFileNames: 'assets/dsearch.js',
          chunkFileNames: 'assets/[name].js',
          assetFileNames: (assetInfo) => {
            if (assetInfo.name && assetInfo.name.endsWith('.css')) {
              return 'assets/dsearch.css';
            }
            return 'assets/[name][extname]';
          },
        },
      },
    },
    plugins: [
      react(),
      tailwindcss(),
      {
        name: 'finalize-static-bundle',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(ROOT_DIR, 'dist');
          // Keep raw uploaded indexer backup files out of the static bundle
          const distRawAttachments = path.resolve(distDir, 'assets/aistudio');
          if (fs.existsSync(distRawAttachments)) {
            fs.rmSync(distRawAttachments, {recursive: true, force: true});
          }
          // Output compiled entry as index.html inside dist/
          const distAppHtml = path.resolve(distDir, 'app.html');
          const distIndexHtml = path.resolve(distDir, 'index.html');
          if (fs.existsSync(distAppHtml)) {
            fs.renameSync(distAppHtml, distIndexHtml);
          }
        },
      },
    ],
    optimizeDeps: {
      include: ['react', 'react-dom', 'react-dom/client', 'lucide-react'],
    },
    resolve: {
      dedupe: ['react', 'react-dom'],
      alias: {
        '@': path.resolve(ROOT_DIR, '.'),
      },
    },
    server: {
      hmr: process.env.DISABLE_HMR !== 'true',
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
