/**
 * Panitia service — list panitia, scan QR verification.
 * Mock mode: hardcoded panitia data untuk development.
 */
import { apiRequest, mockDelay, IS_MOCK } from './api.js'

const MOCK_PANITIA = [
  { id: 1, name: 'Panitia Ice Breaking', location: 'Lapangan Kampus', status: 'open', points: 80, icon: 'Users', color: '#FF6B5C', manualCode: 'ABC123', scanned: false, scheduledDay: 1 },
  { id: 2, name: 'Panitia Campus Tour', location: 'Seluruh Kampus', status: 'open', points: 120, icon: 'MapPin', color: '#4FB6E8', manualCode: 'DEF456', scanned: true, scheduledDay: 1 },
  { id: 3, name: 'Panitia Departemen Run', location: 'Gedung Fikom', status: 'open', points: 150, icon: 'Zap', color: '#35C4BE', manualCode: 'GHI789', scanned: false, scheduledDay: 1 },
  { id: 4, name: 'Panitia Media Hunt', location: 'Area Kampus', status: 'closed', points: 100, icon: 'Search', color: '#FF9838', manualCode: 'JKL012', scanned: false, scheduledDay: 1 },
  { id: 5, name: 'Panitia Communication Game', location: 'Aula Fikom', status: 'closed', points: 200, icon: 'MessageCircle', color: '#FF7BA6', manualCode: 'MNO345', scanned: false, scheduledDay: 1 },
]

export const panitiaService = {
  async getAll() {
    if (IS_MOCK) {
      await mockDelay(400)
      return MOCK_PANITIA
    }
    return apiRequest('/panitia')
  },

  async scanQR(qrToken) {
    if (IS_MOCK) {
      await mockDelay(600)
      throw new Error('Scan QR membutuhkan backend aktif')
    }
    return apiRequest('/panitia/scan', {
      method: 'POST',
      body: JSON.stringify({ qrToken }),
    })
  },

  async unlockManual(challengeId, manualCode) {
    if (IS_MOCK) {
      await mockDelay(600)
      const p = MOCK_PANITIA.find(p => p.id === challengeId)
      if (!p) throw new Error('Challenge tidak ditemukan')
      if (p.manualCode !== manualCode.toUpperCase()) throw new Error('Kode manual salah')
      if (p.scanned) throw new Error('Kamu sudah unlock challenge ini')
      p.scanned = true
      return { success: true, panitia: { id: p.id, name: p.name, points: p.points } }
    }
    return apiRequest('/panitia/unlock-manual', {
      method: 'POST',
      body: JSON.stringify({ challengeId, manualCode }),
    })
  },

  async revealChallenge(challengeId, revealCode) {
    if (IS_MOCK) {
      await mockDelay(600)
      return { success: true }
    }
    return apiRequest('/panitia/reveal', {
      method: 'POST',
      body: JSON.stringify({ challengeId, revealCode }),
    })
  },

  async getById(id) {
    if (IS_MOCK) {
      await mockDelay(200)
      return MOCK_PANITIA.find((p) => p.id === id)
    }
    return apiRequest(`/panitia/${id}`)
  },

  async create(data) {
    if (IS_MOCK) {
      await mockDelay(400)
      const created = { id: Date.now(), scanned: false, ...data }
      MOCK_PANITIA.push(created)
      return created
    }
    return apiRequest('/admin/panitia', {
      method: 'POST',
      body: JSON.stringify(data),
    })
  },

  async updateStatus(id, status) {
    if (IS_MOCK) {
      await mockDelay(200)
      const p = MOCK_PANITIA.find((p) => p.id === id)
      if (p) p.status = status
      return { success: true }
    }
    return apiRequest(`/admin/panitia/${id}/toggle`, {
      method: 'PUT',
      body: JSON.stringify({ status }),
    })
  },

  async update(id, data) {
    if (IS_MOCK) {
      await mockDelay(400)
      const p = MOCK_PANITIA.find(p => p.id === id)
      if (p) Object.assign(p, data)
      return { ...p }
    }
    return apiRequest(`/admin/panitia/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    })
  },

  async delete(id) {
    if (IS_MOCK) {
      await mockDelay(200)
      const idx = MOCK_PANITIA.findIndex((p) => p.id === id)
      if (idx >= 0) MOCK_PANITIA.splice(idx, 1)
      return { success: true }
    }
    return apiRequest(`/admin/panitia/${id}`, { method: 'DELETE' })
  },
}
