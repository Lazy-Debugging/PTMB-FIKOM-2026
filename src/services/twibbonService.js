import { apiRequest, getToken } from './api.js'

const BASE_URL = import.meta.env.VITE_API_URL || ''

export const twibbonService = {
  // ===== User / Panitia =====

  async getFrames() {
    return apiRequest('/twibbon/frames')
  },

  async getFilters() {
    return apiRequest('/twibbon/filters')
  },

  async getSettings() {
    return apiRequest('/settings')
  },

  // ===== Admin =====

  async adminGetFrames() {
    return apiRequest('/admin/twibbon/frames')
  },

  async adminCreateFrame(payload) {
    return apiRequest('/admin/twibbon/frames', {
      method: 'POST',
      body: JSON.stringify(payload),
    })
  },

  async adminUpdateFrame(id, payload) {
    return apiRequest(`/admin/twibbon/frames/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    })
  },

  async adminDeleteFrame(id) {
    return apiRequest(`/admin/twibbon/frames/${id}`, {
      method: 'DELETE',
    })
  },

  async adminGetFilters() {
    return apiRequest('/admin/twibbon/filters')
  },

  async adminCreateFilter(payload) {
    return apiRequest('/admin/twibbon/filters', {
      method: 'POST',
      body: JSON.stringify(payload),
    })
  },

  async adminUpdateFilter(id, payload) {
    return apiRequest(`/admin/twibbon/filters/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    })
  },

  async adminDeleteFilter(id) {
    return apiRequest(`/admin/twibbon/filters/${id}`, {
      method: 'DELETE',
    })
  },

  async adminUpdateSettings(payload) {
    return apiRequest('/admin/settings', {
      method: 'PUT',
      body: JSON.stringify(payload)
    })
  },

  /**
   * Upload a file (video/image) to the twibbon storage bucket.
   * Returns { url, path }.
   */
  async uploadFile(file) {
    const formData = new FormData()
    formData.append('file', file)

    const token = getToken()
    const response = await fetch(`${BASE_URL}/admin/twibbon/upload`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
      },
      body: formData,
    })

    if (!response.ok) {
      const error = await response.json().catch(() => ({}))
      throw new Error(error.message || 'Gagal upload file')
    }

    return response.json()
  },
}
