export interface PublicSettings {
  site: { name: string; support_email: string | null; social_links: Record<string, string> | null }
  banner: string | null
  registration: { employers_open: boolean }
}

/** GET /settings/public, fetched once per app load and shared (banner, footer, registration). */
export function usePublicSettings() {
  const { api } = useApi()
  return useAsyncData('public-settings', () => api<PublicSettings>('/settings/public'), {
    lazy: true,
    // Reuse whatever an earlier component (or the SSR payload) already fetched, but let an explicit refresh()
    // (e.g. after an admin saves settings) refetch — Nuxt passes the cause, as its default getCachedData does.
    getCachedData: (key, nuxtApp, ctx) => {
      if (ctx.cause === 'refresh:manual' || ctx.cause === 'refresh:hook') return undefined
      return (nuxtApp.payload.data[key] ?? nuxtApp.static.data[key]) as PublicSettings | undefined
    },
  })
}
