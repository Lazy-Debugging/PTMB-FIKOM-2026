import { defineStore } from 'pinia'
import { ref } from 'vue'

let toastId = 0

export const useToastStore = defineStore('toast', () => {
  const toasts = ref([])

  function show(message, variant = 'info', duration = 3000) {
    const id = ++toastId
    toasts.value.push({ id, message, variant, duration })
    if (duration > 0) {
      setTimeout(() => dismiss(id), duration)
    }
    return id
  }

  function success(message, duration) {
    return show(message, 'success', duration)
  }

  function error(message, duration) {
    return show(message, 'error', duration ?? 4000)
  }

  function info(message, duration) {
    return show(message, 'info', duration)
  }

  function warning(message, duration) {
    return show(message, 'warning', duration)
  }

  function dismiss(id) {
    toasts.value = toasts.value.filter((t) => t.id !== id)
  }

  function clear() {
    toasts.value = []
  }

  return { toasts, show, success, error, info, warning, dismiss, clear }
})
