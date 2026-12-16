import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Standard Vite configuration for React + TypeScript
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': '/src',
    },
  },
});