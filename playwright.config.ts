import { defineConfig } from '@playwright/test';

const baseURL = 'http://127.0.0.1:' + (process.env.REALTM_PORT || '47831');

export default defineConfig({
  testDir: './tests',
  workers: 1,
  timeout: 180000,
  expect: {
    timeout: 20000
  },
  use: {
    baseURL,
    viewport: { width: 1440, height: 900 },
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    launchOptions: {
      args: [
        '--enable-webgl',
        '--use-angle=swiftshader',
        '--enable-unsafe-swiftshader'
      ]
    }
  },
  webServer: {
    command: 'node server.mjs',
    url: baseURL,
    reuseExistingServer: !process.env.CI,
    timeout: 120000
  }
});