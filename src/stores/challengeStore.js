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
    panitiaList.value.filter((p) => p.scanned).reduce((sum, p) => sum + p.points, 0)
  )

  const completedCount = computed(() =>
    panitiaList.value.filter((p) => p.scanned).length
  )

  const openCount = computed(() =>
    panitiaList.value.filter((p) => p.status === 'open' && !p.scanned).length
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
        checkBadges()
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
        checkBadges()
      }
      return result
    } catch (e) {
      throw e
    } finally {
      isScanning.value = false
    }
  }

  function getPanitiaStatus(panitia) {
    if (panitia.scanned) return 'completed'
    if (panitia.status === 'open') return 'active'
    return 'locked'
  }

  function checkBadges() {
    const authStore = useAuthStore()
    const toast = useToast()
    if (!authStore.user) return

    if (!authStore.user.badges) {
      authStore.user.badges = []
    }

    // Mock logic for "Speed Demon"
    if (!authStore.user.badges.includes('speed_demon') && Math.random() > 0.5) {
      authStore.user.badges.push('speed_demon')
      toast.success('🎉 Selamat! Kamu mendapat Badge: Speed Demon!')
    }

    // Mock logic for "First Blood"
    if (!authStore.user.badges.includes('first_blood') && Math.random() > 0.8) {
      authStore.user.badges.push('first_blood')
      toast.success('🎯 First Blood! Kamu yang pertama di challenge ini!')
    }

    // Mock logic for "Completionist"
    if (!authStore.user.badges.includes('completionist') && completedCount.value === totalCount.value) {
      authStore.user.badges.push('completionist')
      toast.success('🏆 Completionist! Semua challenge selesai!')
    }
  }

  return {
    panitiaList, isLoading, error, isScanning,
    totalPoints, completedCount, openCount, totalCount,
    fetchPanitia, scanQR, unlockManual, getPanitiaStatus,
  }
})
