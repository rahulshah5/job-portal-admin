export default defineNuxtRouteMiddleware(async () => {
  const auth = useAuthStore()
  if (!auth.isAuthenticated) return
  if (!auth.user) await auth.fetchMe()
  if (auth.user?.role === 'admin') return navigateTo('/')
})
