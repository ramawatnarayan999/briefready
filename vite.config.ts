import { createHash } from 'node:crypto';
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { loadEnv } from 'vite';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const themeScript = `try{var t=localStorage.getItem('briefready-theme');document.documentElement.dataset.theme=t==='dark'?'dark':'light'}catch(e){document.documentElement.dataset.theme='light'}`;
  const scriptHash = createHash('sha256').update(themeScript).digest('base64');
  let apiOrigin = '';
  if (env.VITE_API_URL) {
    try { apiOrigin = ' ' + new URL(env.VITE_API_URL).origin; } catch { /* Invalid endpoint is handled by the API fallback. */ }
  }
  const csp = `default-src 'self'; base-uri 'self'; object-src 'none'; script-src 'self' 'sha256-${scriptHash}'; style-src 'self' 'unsafe-inline'; font-src 'self'; img-src 'self' data:; connect-src 'self'${apiOrigin}`;
  return {
    // GitHub Pages project sites live below /<repository>/; local dev stays at /.
    base: process.env.VITE_BASE || '/',
    plugins: [
      react(),
      tailwindcss(),
      {
        name: 'briefready-security-meta',
        transformIndexHtml: {
          order: 'pre',
          handler(html) {
            return html.replace('<head>', `<head><meta http-equiv="Content-Security-Policy" content="${csp}"><script>${themeScript}</script>`);
          },
        },
      },
    ],
    test: { environment: 'jsdom', globals: true, exclude: ['e2e/**', 'node_modules/**'] },
  };
});
