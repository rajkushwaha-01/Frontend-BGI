import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [
    react({
      jsxRuntime: 'automatic', // Use automatic JSX runtime (React 17+)
    })
  ],
  server: {
    port: 5173,
  }
});
