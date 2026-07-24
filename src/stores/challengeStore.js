import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { panitiaService } from '@/services/panitiaService.js'
import { useAuthStore } from '@/stores/authStore.js'
import { useToast } from '@/composables/useToast.js'

export const useChallengeStore = defineStore('challenge', () => {
  const panitiaList = ref([])
  const isLoading = ref(false)
  const error = ref(null)
  const isScanning = ref(false)

  const totalPoints = computed(() =>
    panitiaList.value.filter((p) => p.scanned || p.isUnlocked).reduce((sum, p) => sum + p.points, 0)
  )

  const completedCount = computed(() =>
    panitiaList.value.filter((p) => p.scanned || p.isUnlocked).length
  )

  const openCount = computed(() =>
    panitiaList.value.filter((p) => p.status === 'open' && !(p.scanned || p.isUnlocked)).length
  )

  const totalCount = computed(() => panitiaList.value.length)

  async function fetchPanitia() {
    isLoading.value = true
    error.value = null
    try {
      panitiaList.value = await panitiaService.getAll()
    } catch (e) {
      error.value = e.message
    } finally {
      isLoading.value = false
    }
  }

  async function scanQR(qrToken) {
    isScanning.value = true
    try {
      const result = await panitiaService.scanQR(qrToken)
      const panitia = panitiaList.value.find((p) => p.id === result.panitia.id)
      if (panitia) {
        panitia.scanned = true
        panitia.isUnlocked = true
      }
      if (result.newBadges && result.newBadges.length > 0) {
        const authStore = useAuthStore()
        if (!authStore.user.badges) authStore.user.badges = []
        authStore.user.badges.push(...result.newBadges)
        authStore.triggerBadgeAnimation(result.newBadges)
      }
      return result
    } catch (e) {
      throw e
    } finally {
      isScanning.value = false
    }
  }

  async function unlockManual(challengeId, manualCode) {
    isScanning.value = true
    try {
      const result = await panitiaService.unlockManual(challengeId, manualCode)
      const panitia = panitiaList.value.find((p) => p.id === result.panitia.id)
      if (panitia) {
        panitia.scanned = true
        panitia.isUnlocked = true
      }
      if (result.newBadges && result.newBadges.length > 0) {
        const authStore = useAuthStore()
        if (!authStore.user.badges) authStore.user.badges = []
        authStore.user.badges.push(...result.newBadges)
        authStore.triggerBadgeAnimation(result.newBadges)
      }
      return result
    } catch (e) {
      throw e
    } finally {
      isScanning.value = false
    }
  }

  async function revealChallenge(challengeId, revealCode) {
    try {
      const result = await panitiaService.revealChallenge(challengeId, revealCode)
      const panitia = panitiaList.value.find((p) => p.id === result.panitia.id)
      if (panitia) {
        Object.assign(panitia, result.panitia)
      }
      return result
    } catch (e) {
      throw e
    }
  }

  function getPanitiaStatus(panitia) {
    if (panitia.scanned || panitia.isUnlocked) return 'completed'
    if (panitia.status === 'open') return 'active'
    return 'locked'
  }

  return {
    panitiaList, isLoading, error, isScanning,
    totalPoints, completedCount, openCount, totalCount,
    fetchPanitia, scanQR, unlockManual, revealChallenge, getPanitiaStatus,
  }
})
