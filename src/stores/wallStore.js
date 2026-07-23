import { defineStore } from 'pinia'
import { ref } from 'vue'
import { wallService } from '@/services/wallService.js'
import { useSettingsStore } from './settingsStore.js'

export const useWallStore = defineStore('wall', () => {
  const messages = ref([])
  const isLoading = ref(false)
  const error = ref(null)
  const mode = ref('open')

  /** Keep settingsStore.wallMode in sync with wall mode */
  function _syncToSettings(newMode) {
    try {
      const settingsStore = useSettingsStore()
      settingsStore.wallMode = newMode
    } catch {
      // settingsStore may not be initialised yet — safe to ignore
    }
  }

  async function fetchMessages() {
    isLoading.value = true
    error.value = null
    try {
      messages.value = await wallService.getMessages()
    } catch (e) {
      error.value = e.message
    } finally {
      isLoading.value = false
    }
  }

  async function addMessage(content, session = 'pesan', isAnonymous = true, authorName = null) {
    try {
      const msg = await wallService.postMessage(content, session, isAnonymous, authorName)
      messages.value.unshift(msg)
      return msg
    } catch (e) {
      error.value = e.message
      throw e
    }
  }

  async function fetchSettings() {
    try {
      const data = await wallService.getSettings()
      mode.value = data.mode
      _syncToSettings(data.mode)
    } catch {
      // silent fail — default open
    }
  }

  async function setMode(newMode) {
    try {
      const data = await wallService.setMode(newMode)
      mode.value = data.mode
      _syncToSettings(data.mode)
    } catch (e) {
      error.value = e.message
      throw e
    }
  }

  return {
    messages, isLoading, error, mode,
    fetchMessages, addMessage, fetchSettings, setMode,
  }
})

