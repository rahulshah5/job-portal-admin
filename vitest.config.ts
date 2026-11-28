import { defineVitestConfig } from '@nuxt/test-utils/config'

export default defineVitestConfig({
  test: {
    environment: 'nuxt',
    environmentOptions: { nuxt: { overrides: { runtimeConfig: { public: { apiBase: '/api/v1' } } } } },
    include: ['tests/**/*.test.ts'],
    // Nuxt environment boot is slow on cold start / Windows.
    hookTimeout: 60000,
    testTimeout: 30000,
  },
})
