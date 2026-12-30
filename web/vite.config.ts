import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react()],
  // The content security policy allows data: URLs for images only, so assets stay separate files.
  build: { assetsInlineLimit: 0 },
});
