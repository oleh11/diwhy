import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';

const empty = fileURLToPath(new URL('./src/stubs/empty.ts', import.meta.url));

export default defineConfig({
  plugins: [react()],
  server: { port: 3000, host: true },
  resolve: {
    // jsPDF only needs these for HTML-to-PDF and SVG import, which this app never calls.
    alias: { html2canvas: empty, canvg: empty, dompurify: empty },
  },
});
