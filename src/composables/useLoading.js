import { ref } from 'vue'

/**
 * Global loading state composable.
 * Untuk skeleton/spinner di seluruh app.
 */
const isLoading = ref(false)
const loadingMessage = ref('')

export function useLoading() {
  function start(message = '') {
    isLoading.value = true
    loadingMessage.value = message
  }

  function stop() {
    isLoading.value = false
    loadingMessage.value = ''
  }

  function withLoading(asyncFn, message = '') {
    return async () => {
      start(message)
      try {
        return await asyncFn()
      } finally {
        stop()
      }
    }
  }

  return { isLoading, loadingMessage, start, stop, withLoading }
}
