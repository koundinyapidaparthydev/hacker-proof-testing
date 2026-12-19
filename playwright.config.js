import { defineConfig, devices } from '@playwright/test'

const targets = { node: 4391, firebase: 4392 }
const profiles = {
  'chromium-desktop': devices['Desktop Chrome'],
  'chromium-phone': devices['Pixel 7'],
  'webkit-desktop': devices['Desktop Safari'],
  'webkit-phone': devices['iPhone 13'],
}
const origin = port => `http://127.0.0.1:${port}`

export default defineConfig({
  testDir: './e2e',
  forbidOnly: true,
  retries: 0,
  workers: 2,
  timeout: 45_000,
  expect: { timeout: 7_000 },
  reporter: 'list',
  use: {
    actionTimeout: 8_000,
    locale: 'en-US',
    screenshot: process.env.CI ? 'off' : 'only-on-failure',
  },
  webServer: Object.entries(targets).map(([target, port]) => ({
    command: `node e2e/serve.js ${target} ${port}`,
    url: origin(port),
    reuseExistingServer: false,
    timeout: 15_000,
  })),
  projects: Object.entries(targets).flatMap(([target, port]) =>
    Object.entries(profiles).map(([profile, device]) => ({
      name: `${target}-${profile}`,
      testIgnore: target === 'node' ? '**/*.firebase.spec.js' : '**/*.node.spec.js',
      metadata: { target },
      use: { ...device, baseURL: origin(port) },
    }))),
})
