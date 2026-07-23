import { storeToRefs } from 'pinia'
import { useWallStore } from '@/stores/wallStore.js'
import { useToast } from '@/composables/useToast.js'

/**
 * Wall composable — fetch messages, post message, 3-mode settings.
 */
export function useWall() {
  const store = useWallStore()
  const toast = useToast()
  const { messages, isLoading, error, mode } = storeToRefs(store)

  async function loadMessages() {
    await store.fetchMessages()
    if (store.error) toast.error('Gagal memuat pesan')
  }

  async function loadSettings() {
    await store.fetchSettings()
  }

  async function postMessage(content, session, isAnonymous, authorName) {
    try {
      await store.addMessage(content, session, isAnonymous, authorName)
      toast.success('Pesan terkirim!')
    } catch (e) {
      toast.error(e.message || 'Gagal mengirim pesan')
      throw e
    }
  }

  async function changeMode(newMode) {
    try {
      await store.setMode(newMode)
      const labels = { hidden: ' disembunyikan', open: ' dibuka', locked: ' dikunci' }
      toast.success(`Wall${labels[newMode] || ' diubah'}`)
    } catch (e) {
      toast.error('Gagal mengubah mode wall')
      throw e
    }
  }

  return {
    messages,
    isLoading,
    error,
    mode,
    loadMessages,
    loadSettings,
    postMessage,
    changeMode,
  }
}
