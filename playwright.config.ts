import { defineConfig } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const isCI = Boolean(process.env.CI);

export default defineConfig({
  testDir: path.join(__dirname, 'e2e', 'specs'),
  outputDir: path.join(__dirname, 'test-results'),
  timeout: Number(process.env.E2E_TIMEOUT_MS ?? 60_000),
  expect: {
    timeout: Number(process.env.E2E_EXPECT_TIMEOUT_MS ?? 10_000),
  },
  fullyParallel: false,
  forbidOnly: isCI,
  maxFailures: isCI ? 8 : 0,
  retries: process.env.E2E_RETRIES ? Number(process.env.E2E_RETRIES) : isCI ? 1 : 0,
  workers: Number(process.env.E2E_WORKERS ?? 1),
  reporter: [
    ['list'],
    ['html', { open: 'never', outputFolder: path.join(__dirname, 'playwright-report') }],
    ['junit', { outputFile: path.join(__dirname, 'test-results', 'junit.xml') }],
    ['json', { outputFile: path.join(__dirname, 'test-results', 'results.json') }],
  ],
  use: {
    actionTimeout: 15_000,
    trace: isCI ? 'on-first-retry' : 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'off',
  },
  projects: [
    {
      name: 'electron-e2e',
      testMatch: /.*\.spec\.ts/,
    },
  ],
});
