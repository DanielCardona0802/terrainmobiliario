import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// En desarrollo, Vite reenvía /api y /media a la API: el navegador ve un solo origen (sin CORS).
// En producción, Firebase Hosting hace lo mismo con "rewrites" hacia Cloud Run.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    strictPort: true,
    proxy: {
      '/api': 'http://127.0.0.1:3000',
      '/media': 'http://127.0.0.1:3000',
    },
  },
  build: {
    sourcemap: false,
  },
});
