import { defineConfig, devices } from '@playwright/test'
import { apiPort, e2eDatabaseUrl, webPort } from './e2e/config.mjs'

const apiOrigin = 'http://127.0.0.1:' + apiPort
const webOrigin = 'http://127.0.0.1:' + webPort
const executablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: false,
  workers: 1,
  retries: 0,
  forbidOnly: Boolean(process.env.CI),
  outputDir: 'test-results/browser',
  reporter: [
    ['list'],
    ['junit', { outputFile: 'test-results/playwright-junit.xml' }],
    ['html', { outputFolder: 'playwright-report', open: 'never' }]
  ],
  use: {
    ...devices['Desktop Chrome'],
    baseURL: webOrigin,
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
    launchOptions: executablePath ? { executablePath } : {}
  },
  webServer: [
    {
      command: 'node e2e/start-api.mjs',
      url: apiOrigin + '/api/ready',
      env: { E2E_DATABASE_URL: e2eDatabaseUrl() },
      reuseExistingServer: false
    },
    {
      command: 'npm run preview -w @secureflow/web -- --host 127.0.0.1 --port ' + webPort + ' --strictPort',
      url: webOrigin,
      env: { API_PROXY_TARGET: apiOrigin },
      reuseExistingServer: false
    }
  ]
})
