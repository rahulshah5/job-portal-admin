import { defineConfig } from '@playwright/test'
import { backendEnv } from './tests/e2e/env'

export default defineConfig({
  testDir: './tests/e2e',
  timeout: 120_000,
  // Cold routes are compiled on demand by the Vite dev server, so the first visit after a fresh start can be slow.
  expect: { timeout: 15_000 },
  // Auth endpoints are rate limited per IP and the PHP dev server is single-threaded: run serially.
  workers: 1,
  globalSetup: './tests/e2e/global-setup.ts',
  use: { baseURL: 'http://localhost:3002', trace: 'retain-on-failure', viewport: { width: 1280, height: 800 } },
  webServer: [
    {
      // `php artisan serve` strips every env var except APP_ENV from the server process, so the e2e DB override
      // would be ignored. Run PHP's built-in server with Laravel's router script directly so the env is inherited.
      command: 'php -S 127.0.0.1:8000 ../vendor/laravel/framework/src/Illuminate/Foundation/resources/server.php',
      cwd: '../backend/public',
      env: backendEnv,
      // /up does not touch the database (the e2e DB is only migrated afterwards, in globalSetup).
      url: 'http://localhost:8000/up',
      // Never reuse an API server that may be bound to the dev database; fail loudly if port 8000 is taken.
      reuseExistingServer: false,
      timeout: 60_000,
    },
    {
      command: 'npm run dev',
      url: 'http://localhost:3002',
      reuseExistingServer: true,
      timeout: 120_000,
    },
  ],
})
