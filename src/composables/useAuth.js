import { storeToRefs } from 'pinia'
import { useAuthStore } from '@/stores/authStore.js'

/**
 * Auth composable — shortcut akses ke authStore + helper functions.
 */
export function useAuth() {
  const authStore = useAuthStore()
  const { user, token, isLoggedIn, isAdmin, isPanitia, isLoading, error } = storeToRefs(authStore)

  async function requireAuth() {
    if (!authStore.isLoggedIn) {
      const restored = await authStore.restoreSession()
      if (!restored) return false
    }
    return true
  }

  async function requireAdmin() {
    if (!authStore.isLoggedIn) {
      const restored = await authStore.restoreSession()
      if (!restored) return false
    }
    return authStore.isAdmin
  }

  return {
    user,
    token,
    isLoggedIn,
    isAdmin,
    isPanitia,
    isLoading,
    error,
    login: authStore.login,
    adminLogin: authStore.adminLogin,
    logout: authStore.logout,
    restoreSession: authStore.restoreSession,
    requireAuth,
    requireAdmin,
  }
}
