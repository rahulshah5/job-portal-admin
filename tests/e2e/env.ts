// The e2e suite must never touch the development database. Every backend process it starts (API server,
// artisan commands) gets these variables. Real process env wins over backend/.env in Laravel, so they take effect.
export const E2E_DATABASE = 'job_portal_e2e'

// The admin account the seeders create in the e2e database (AdminSeeder reads ADMIN_EMAIL / ADMIN_PASSWORD).
export const ADMIN_EMAIL = process.env.E2E_ADMIN_EMAIL || 'admin@e2e.test'
export const ADMIN_PASSWORD = process.env.E2E_ADMIN_PASSWORD || 'Str0ngAdminPassw0rd'

export const backendEnv = {
  APP_ENV: 'testing',
  DB_DATABASE: E2E_DATABASE,
  MAIL_MAILER: 'log',
  QUEUE_CONNECTION: 'sync',
  ADMIN_EMAIL,
  ADMIN_PASSWORD,
  // The specs sign in with a password only.
  PORTAL_ADMIN_REQUIRE_2FA: 'false',
  // Jobs publish straight away unless a spec turns moderation on (admin.spec does, via the settings API).
  PORTAL_AUTO_APPROVE_JOBS: 'true',
}
