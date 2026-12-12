import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir: './e2e',
  testMatch: ['features.spec.ts', 'event-compliance.spec.ts', 'print-export.spec.ts'],
  timeout: 30000,
  fullyParallel: false,
  reporter: 'dot',
  use: {
    baseURL: 'http://127.0.0.1:4188',
    browserName: 'chromium',
  },
  webServer: {
    command: 'npm run preview -- --host 127.0.0.1 --port 4188 --bypass-lock',
    url: 'http://127.0.0.1:4188',
    reuseExistingServer: false,
    timeout: 30000,
  },
});
