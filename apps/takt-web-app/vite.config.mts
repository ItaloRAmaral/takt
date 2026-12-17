import { reactRouter } from '@react-router/dev/vite';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vite';

export default defineConfig({
  root: import.meta.dirname,
  cacheDir: '../../node_modules/.vite/apps/takt-web-app',
  plugins: [tailwindcss(), reactRouter()],
  worker: { format: 'es' },
});
