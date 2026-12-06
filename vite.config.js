import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

/**
 * KeyQuest ships as a static site (GitHub Pages), where response headers can't
 * be configured. A <meta> CSP is the next best thing. It is injected for
 * production builds only, because the dev server needs inline scripts for HMR.
 */
const cspForBuild = () => ({
  name: 'keyquest-csp',
  apply: 'build',
  transformIndexHtml: () => [
    {
      tag: 'meta',
      attrs: {
        'http-equiv': 'Content-Security-Policy',
        content: [
          "default-src 'self'",
          "script-src 'self'",
          "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
          "font-src 'self' https://fonts.gstatic.com",
          "img-src 'self' data: blob:",
          "connect-src 'self'",
          "object-src 'none'",
          "base-uri 'self'",
          "form-action 'none'"
        ].join('; ')
      },
      injectTo: 'head-prepend'
    }
  ]
});

export default defineConfig({
  // Relative base: works on https://user.github.io/KeyQuest/ and on any other static host.
  base: './',
  plugins: [react(), cspForBuild()],
  server: { port: 3000, strictPort: false },
  build: { outDir: 'build', sourcemap: false, target: 'es2020' },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.js'],
    css: false,
    pool: 'threads',
    maxWorkers: 2,
    testTimeout: 20000,
    restoreMocks: true
  }
});
