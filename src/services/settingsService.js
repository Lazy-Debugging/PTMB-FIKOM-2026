/**
 * Settings service — app settings (wallMode, eventDay, maintenance).
 */
import { apiRequest, mockDelay, IS_MOCK } from './api.js'

export let mockSettings = {
  wallMode: 'open',
  eventDay: 2,
  maintenance: false,
}

/** Allow wallService to sync mode changes back in mock mode */
export function updateMockWallMode(mode) {
  mockSettings = { ...mockSettings, wallMode: mode }
}

export const settingsService = {
  async get() {
    if (IS_MOCK) {
      await mockDelay(200)
      return { ...mockSettings }
    }
    return apiRequest('/settings')
  },

  async update(payload) {
    if (IS_MOCK) {
      await mockDelay(300)
      mockSettings = { ...mockSettings, ...payload }
      return { ...mockSettings }
    }
    return apiRequest('/settings', {
      method: 'PUT',
      body: JSON.stringify(payload),
    })
  },
}
