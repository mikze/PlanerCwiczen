import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Frontend w dev-mode przekazuje /api do backendu ASP.NET (port z launchSettings.json).
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:5180',
        changeOrigin: true,
      },
    },
  },
});
