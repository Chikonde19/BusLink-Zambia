export default defineNuxtRouteMiddleware(async (to) => {
  const requestFetch = useRequestFetch()
  let user: { role: string } | undefined
  try {
    const response = await requestFetch<{ user: { role: string } }>('/api/auth/me')
    user = response.user
  } catch {
    return navigateTo({ path: '/login', query: { redirect: to.fullPath } })
  }

  const allowedRoles: Record<string, string[]> = {
    '/dashboard': ['passenger'],
    '/booking': ['passenger'],
    '/company-admin': ['company_admin'],
    '/super-admin': ['super_admin']
  }
  if (!allowedRoles[to.path]?.includes(user.role)) {
    if (user.role === 'company_admin') return navigateTo('/company-admin')
    if (user.role === 'super_admin') return navigateTo('/super-admin')
    return navigateTo('/dashboard')
  }
})
