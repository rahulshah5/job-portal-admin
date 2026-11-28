// Admin console: a client-rendered SPA behind a login, served on its own origin (e.g. admin.example.com).
// It talks to the same Laravel API as the public site (../backend), using only /auth/* and /admin/* endpoints.
export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  // Same classic layout as the web app: layouts/, pages/, components/ at the repository root.
  srcDir: '.',
  ssr: false,
  modules: ['@nuxt/eslint', '@nuxt/ui', '@pinia/nuxt', '@vueuse/nuxt', '@nuxt/test-utils/module'],
  css: ['~/assets/css/main.css'],
  // Design system v4 (shared with the web app): Public Sans as a variable font so the 550 weight renders exactly.
  fonts: {
    families: [{ name: 'Public Sans', provider: 'google', weights: ['400 700'], styles: ['normal', 'italic'] }],
  },
  colorMode: { preference: 'light', fallback: 'light' },
  runtimeConfig: {
    public: {
      apiBase: 'http://localhost:8000/api/v1',
      // The public site: "View on site" links, password reset.
      siteUrl: 'http://localhost:3000',
      siteName: 'Job Portal',
    },
  },
  typescript: { strict: true },
  app: {
    head: {
      titleTemplate: '%s · Job Portal Admin',
      meta: [{ name: 'robots', content: 'noindex, nofollow' }],
    },
  },
})
