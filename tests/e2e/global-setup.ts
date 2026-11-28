import { execFileSync } from 'node:child_process'
import { backendEnv, E2E_DATABASE } from './env'

const run = (args: string[]) => execFileSync('php', ['artisan', ...args], {
  cwd: '../backend',
  env: { ...process.env, ...backendEnv },
  encoding: 'utf8',
  stdio: ['ignore', 'pipe', 'pipe'],
})

// Resets the dedicated e2e database (job_portal_e2e) to a freshly seeded state before the run.
// Set E2E_SKIP_MIGRATE=1 to keep existing data.
export default function globalSetup() {
  const resolved = run(['tinker', '--execute=echo app()->environment() . "|" . DB::connection()->getDatabaseName();']).trim().split(/\s+/).pop() ?? ''
  const [appEnv, database] = resolved.split('|')
  if (!appEnv || appEnv === 'production') {
    throw new Error(`Refusing to reset the database: resolved APP_ENV is "${appEnv ?? 'unknown'}"`)
  }
  if (database !== E2E_DATABASE) {
    throw new Error(`Refusing to reset the database: expected "${E2E_DATABASE}" but the backend resolved "${database}"`)
  }
  if (process.env.E2E_SKIP_MIGRATE) return
  run(['migrate:fresh', '--seed'])
  run(['db:seed', '--class=DemoSeeder'])
}
