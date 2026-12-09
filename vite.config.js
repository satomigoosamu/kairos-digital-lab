import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';

export default defineConfig({
  plugins: [react()],
  build: {
    target: 'es2022',
    outDir: 'dist',
    rollupOptions: { input: {
      workspace: fileURLToPath(new URL('./index.html', import.meta.url)),
      start: fileURLToPath(new URL('./start/index.html', import.meta.url)),
    } },
  },
});
