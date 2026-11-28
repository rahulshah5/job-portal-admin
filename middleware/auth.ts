// Every page except /login: a signed-in admin is required.
export default defineNuxtRouteMiddleware(async (to) => {
  const auth = useAuthStore()
  if (!auth.isAuthenticated) return navigateTo({ path: '/login', query: { redirect: to.fullPath } })
  if (!auth.user) await auth.fetchMe()
  if (!auth.user) return navigateTo({ path: '/login', query: { redirect: to.fullPath } })
  // A non-admin token (e.g. pasted from the public site) is never used here.
  if (auth.user.role !== 'admin') {
    await auth.logout()
    return navigateTo('/login')
  }
})
