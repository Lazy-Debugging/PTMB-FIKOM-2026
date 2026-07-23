import { ref, onMounted, onUnmounted } from 'vue'
import { offlineCache } from '@/services/offlineCache.js'
import { apiRequest } from '@/services/api.js'
import { useToast } from '@/composables/useToast.js'

/**
 * Offline-aware composable — detect online/offline status,
 * replay write queue when back online, and cache GET responses.
 */
export function useOfflineAware() {
  const isOnline = ref(navigator.onLine)
  const isReplaying = ref(false)
  const pendingWrites = ref(0)
  const toast = useToast()

  let onLineHandler = null
  let offLineHandler = null

  async function replayQueue() {
    if (!navigator.onLine) return
    const queue = await offlineCache.getWriteQueue()
    if (queue.length === 0) return

    isReplaying.value = true
    pendingWrites.value = queue.length

    for (const op of queue) {
      try {
        await apiRequest(op.path, {
          method: op.method,
          body: op.body ? JSON.stringify(op.body) : undefined,
        })
        await offlineCache.removeWrite(op.id)
        pendingWrites.value--
      } catch (e) {
        console.error('Replay failed for op:', op, e)
      }
    }

    isReplaying.value = false
    if (pendingWrites.value === 0 && queue.length > 0) {
      toast.success('Sinkronisasi selesai')
    }
  }

  async function queueOperation(path, method, body) {
    await offlineCache.queueWrite({ path, method, body })
    pendingWrites.value++
    toast.info('Tersimpan offline, akan dikirim saat online')
  }

  onMounted(() => {
    onLineHandler = () => {
      isOnline.value = true
      toast.success('Kembali online')
      replayQueue()
    }
    offLineHandler = () => {
      isOnline.value = false
      toast.warning('Kamu sedang offline')
    }
    window.addEventListener('online', onLineHandler)
    window.addEventListener('offline', offLineHandler)

    if (isOnline.value) {
      replayQueue()
    }
  })

  onUnmounted(() => {
    if (onLineHandler) window.removeEventListener('online', onLineHandler)
    if (offLineHandler) window.removeEventListener('offline', offLineHandler)
  })

  return {
    isOnline,
    isReplaying,
    pendingWrites,
    replayQueue,
    queueOperation,
  }
}
