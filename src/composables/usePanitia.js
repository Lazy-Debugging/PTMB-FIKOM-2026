import { ref, computed } from 'vue'
import { storeToRefs } from 'pinia'
import { useChallengeStore } from '@/stores/challengeStore.js'
import { useToast } from '@/composables/useToast.js'

/**
 * Panitia composable — fetch list, scan QR, filter by status.
 */
export function usePanitia() {
  const store = useChallengeStore()
  const toast = useToast()

  const {
    panitiaList, isLoading, error, isScanning,
    totalPoints, completedCount, openCount, totalCount,
  } = storeToRefs(store)

  const filter = ref('all') // all | active | completed

  const filteredPanitia = computed(() => {
    const status = filter.value
    if (status === 'all') return panitiaList.value
    return panitiaList.value.filter((p) => store.getPanitiaStatus(p) === status)
  })

  async function loadPanitia() {
    await store.fetchPanitia()
    if (store.error) {
      toast.error('Gagal memuat daftar panitia')
    }
  }

  async function verifyScan(qrToken) {
    try {
      const result = await store.scanQR(qrToken)
      toast.success(`Challenge ${result.panitia.name} selesai! +${result.panitia.points} poin`)
      return result
    } catch (e) {
      toast.error(e.message || 'QR tidak valid')
      throw e
    }
  }

  async function verifyManualUnlock(challengeId, manualCode) {
    try {
      const result = await store.unlockManual(challengeId, manualCode)
      toast.success(`Challenge ${result.panitia.name} selesai! +${result.panitia.points} poin`)
      return result
    } catch (e) {
      toast.error(e.message || 'Kode manual tidak valid')
      throw e
    }
  }

  async function revealChallenge(challengeId, revealCode) {
    try {
      const result = await store.revealChallenge(challengeId, revealCode)
      toast.success(`Rahasia challenge berhasil dibuka!`)
      return result
    } catch (e) {
      toast.error(e.message || 'Kode rahasia salah')
      throw e
    }
  }

  return {
    panitiaList,
    isLoading,
    error,
    isScanning,
    totalPoints,
    completedCount,
    openCount,
    totalCount,
    filter,
    filteredPanitia,
    loadPanitia,
    verifyScan,
    verifyManualUnlock,
    revealChallenge,
    getPanitiaStatus: store.getPanitiaStatus,
  }
}
