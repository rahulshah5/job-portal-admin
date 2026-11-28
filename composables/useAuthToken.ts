const KEY = 'admin_auth_token'

/**
 * Bearer token storage: the `admin_auth_token` cookie on the admin origin. A distinct name from the public
 * site's `auth_token`, so the two sessions never overwrite each other when both apps share a parent domain.
 */
export function useAuthToken() {
  const cookie = useCookie<string | null>(KEY, {
    maxAge: 60 * 60 * 24 * 30,
    sameSite: 'strict',
    secure: !import.meta.dev,
    default: () => null,
  })

  return { token: cookie }
}
