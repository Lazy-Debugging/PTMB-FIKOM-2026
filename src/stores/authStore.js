import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { authService } from '@/services/authService.js'
import { setToken, getToken } from '@/services/api.js'

export const useAuthStore = defineStore('auth', () => {
  const user = ref(null)
  const token = ref(getToken())
  const isLoading = ref(false)
  const error = ref(null)
  const newBadgesQueue = ref([])

  const isLoggedIn = computed(() => !!token.value && !!user.value)
  const isAdmin = computed(() => user.value?.role === 'admin')
  const isPanitia = computed(() => user.value?.role === 'panitia')

  async function login(nim, accessCode) {
    isLoading.value = true
    error.value = null
    try {
      const data = await authService.login(nim, accessCode)
      user.value = data.user
      token.value = data.token
      setToken(data.token)
      return { success: true }
    } catch (e) {
      error.value = e.message
      return { success: false, error: e.message }
    } finally {
      isLoading.value = false
    }
  }

  async function adminLogin(pin) {
    isLoading.value = true
    error.value = null
    try {
      const data = await authService.adminLogin(pin)
      user.value = data.user
      token.value = data.token
      setToken(data.token)
      return { success: true }
    } catch (e) {
      error.value = e.message
      return { success: false, error: e.message }
    } finally {
      isLoading.value = false
    }
  }

  async function restoreSession() {
    if (!token.value) return false
    try {
      const data = await authService.verifySession()
      user.value = data.user
      return true
    } catch (e) {
      const msg = e?.message || ''
      if (!msg.toLowerCase().includes('failed to fetch') && !msg.toLowerCase().includes('network')) {
        logout()
      }
      return false
    }
  }

  function logout() {
    user.value = null
    token.value = null
    setToken(null)
    localStorage.removeItem('ptmb_has_seen_bumper')
  }

  function triggerBadgeAnimation(badgeIds) {
    if (badgeIds && badgeIds.length) {
      newBadgesQueue.value.push(...badgeIds)
    }
  }

  function shiftBadgeAnimation() {
    return newBadgesQueue.value.shift()
  }

  return {
    user, token, isLoading, error, newBadgesQueue,
    isLoggedIn, isAdmin, isPanitia,
    login, adminLogin, restoreSession, logout,
    triggerBadgeAnimation, shiftBadgeAnimation,
  }
})
