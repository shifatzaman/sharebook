import { defineConfig, devices } from '@playwright/test';

const PORT = '4517';

export default defineConfig({
  testDir: 'web/e2e',
  forbidOnly: Boolean(process.env.CI),
  use: { baseURL: `http://localhost:${PORT}` },
  webServer: {
    command: 'npm start',
    env: { PORT },
    url: `http://localhost:${PORT}/healthz`,
  },
  projects: [
    { name: 'chrome', use: devices['Desktop Chrome'] },
    { name: 'firefox', use: devices['Desktop Firefox'] },
    { name: 'webkit', use: devices['Desktop Safari'] },
  ],
});
