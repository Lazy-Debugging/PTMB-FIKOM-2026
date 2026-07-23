import { useToastStore } from '@/stores/toastStore.js'

/**
 * Toast composable — shortcut untuk akses toast dari mana saja.
 */
export function useToast() {
  const toastStore = useToastStore()

  return {
    success: toastStore.success,
    error: toastStore.error,
    info: toastStore.info,
    warning: toastStore.warning,
    dismiss: toastStore.dismiss,
    clear: toastStore.clear,
  }
}
