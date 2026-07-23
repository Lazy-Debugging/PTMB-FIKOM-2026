import { defineStore } from 'pinia'
import { ref } from 'vue'
import { settingsService } from '@/services/settingsService.js'

export const useSettingsStore = defineStore('settings', () => {
  const wallMode = ref('open')
  const eventDay = ref(1)
  const maintenance = ref(false)
  const isLoaded = ref(false)

  async function fetch() {
    try {
      const data = await settingsService.get()
      wallMode.value = data.wallMode || 'open'
      eventDay.value = data.eventDay ?? 1
      maintenance.value = data.maintenance ?? false
      isLoaded.value = true
    } catch {
      isLoaded.value = true
    }
  }

  async function update(payload) {
    try {
      const data = await settingsService.update(payload)
      if (data.wallMode !== undefined) wallMode.value = data.wallMode
      if (data.eventDay !== undefined) eventDay.value = data.eventDay
      if (data.maintenance !== undefined) maintenance.value = data.maintenance
    } catch (e) {
      throw e
    }
  }

  return { wallMode, eventDay, maintenance, isLoaded, fetch, update }
})
