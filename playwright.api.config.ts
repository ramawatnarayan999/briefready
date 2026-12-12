import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  testMatch: 'api.spec.ts',
  timeout: 30000,
  fullyParallel: false,
  reporter: 'dot',
  use: { baseURL: 'http://127.0.0.1:4175', browserName: 'chromium' },
  webServer: {
    command: 'VITE_API_URL=http://127.0.0.1:4176 npm run dev -- --bypass-lock --host 127.0.0.1 --port 4175',
    url: 'http://127.0.0.1:4175',
    reuseExistingServer: false,
    timeout: 30000,
  },
});
