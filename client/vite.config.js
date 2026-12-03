import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({ plugins: [react()], server: { port: 5173 }, build: { sourcemap: true, rollupOptions: { output: { manualChunks(id) { const path = id.replaceAll('\\', '/'); if (path.includes('/node_modules/recharts/')) return 'recharts'; const match = path.match(/\/node_modules\/(d3-[^/]+)\//); if (match) return match[1]; } } } } });
