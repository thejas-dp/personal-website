import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// base './' so the build works from any static path (Vercel, Netlify, a sub-folder).
export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss()],
});
