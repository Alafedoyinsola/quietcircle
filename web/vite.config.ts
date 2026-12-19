import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// COOP/COEP let the Zama SDK run its FHE backend multithreaded in the browser. Hosts that cannot
// set them (GitHub Pages) still work: the SDK detects this and runs single-threaded.
const isolation = {
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Cross-Origin-Embedder-Policy': 'credentialless',
};

export default defineConfig({
  // GitHub Pages serves the site under /<repo>/; the deploy workflow sets VITE_BASE.
  base: process.env.VITE_BASE ?? '/',
  plugins: [react()],
  server: { headers: isolation },
  preview: { headers: isolation },
  build: { target: 'es2022' },
  optimizeDeps: { esbuildOptions: { target: 'es2022' } },
});
