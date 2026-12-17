import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: 'tests/e2e',
  testMatch: '**/*.spec.ts',
  use: {
    baseURL: 'http://localhost:8787',
    launchOptions: { executablePath: '/opt/pw-browsers/chromium' },
  },
  webServer: {
    command: 'npm run build && npx wrangler dev --port 8787 --local',
    url: 'http://localhost:8787',
    reuseExistingServer: false,
    timeout: 120_000,
  },
});
